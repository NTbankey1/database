use axum::{extract::State, Json, http::StatusCode};
use std::sync::Arc;
use crate::AppState;
use crate::models::{TransferRequest, TransferResponse};
use uuid::Uuid;

pub async fn transfer_funds(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<TransferRequest>,
) -> Result<Json<TransferResponse>, StatusCode> {
    if payload.amount <= rust_decimal::Decimal::ZERO {
        return Err(StatusCode::BAD_REQUEST);
    }

    // Start transaction
    let mut tx = state.pool.begin().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // 1. Lock Sender Account (SELECT FOR UPDATE)
    // Critical: Prevents race conditions (double spending)
    // Order locks to avoid deadlocks (e.g., always lock smaller ID first)
    // For simplicity here, we assume from_id != to_id and just lock sender first
    let sender = sqlx::query!(
        "SELECT balance FROM accounts WHERE id = $1 FOR UPDATE",
        payload.from_account_id
    )
    .fetch_optional(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    if sender.balance < payload.amount {
        return Err(StatusCode::BAD_REQUEST); // Insufficient funds
    }

    // 2. Lock Receiver Account
    let _receiver = sqlx::query!(
        "SELECT id FROM accounts WHERE id = $1 FOR UPDATE",
        payload.to_account_id
    )
    .fetch_optional(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    // 3. Perform Transfer
    // Debit Sender
    sqlx::query!(
        "UPDATE accounts SET balance = balance - $1, version = version + 1 WHERE id = $2",
        payload.amount, payload.from_account_id
    )
    .execute(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Credit Receiver
    sqlx::query!(
        "UPDATE accounts SET balance = balance + $1, version = version + 1 WHERE id = $2",
        payload.amount, payload.to_account_id
    )
    .execute(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // 4. Create Audit Log
    let transaction_id = Uuid::new_v4();
    sqlx::query!(
        "INSERT INTO transactions (id, from_account_id, to_account_id, amount, type) VALUES ($1, $2, $3, $4, 'transfer')",
        transaction_id, payload.from_account_id, payload.to_account_id, payload.amount
    )
    .execute(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Commit
    tx.commit().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(TransferResponse {
        transaction_id,
        status: "success".to_string(),
    }))
}
