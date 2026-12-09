use axum::{extract::State, Json, http::StatusCode};
use std::sync::Arc;
use crate::AppState;
use crate::models::{CreateOrderRequest, OrderResponse, OrderStatus};
use rust_decimal::Decimal;
use uuid::Uuid;

pub async fn create_order(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateOrderRequest>,
) -> Result<Json<OrderResponse>, StatusCode> {
    // Start transaction
    let mut tx = state.pool.begin().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let mut total_amount = Decimal::ZERO;
    let order_id = Uuid::new_v4();

    // 1. Create Order (initial)
    sqlx::query!(
        "INSERT INTO orders (id, customer_email, total_amount, status) VALUES ($1, $2, $3, $4)",
        order_id, payload.customer_email, total_amount, OrderStatus::Pending as OrderStatus
    )
    .execute(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // 2. Process Items
    for item in payload.items {
        // Check stock & get price
        let product = sqlx::query!(
            "SELECT price, stock_quantity FROM products WHERE id = $1 FOR UPDATE",
            item.product_id
        )
        .fetch_optional(&mut *tx)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::BAD_REQUEST)?; // Product not found

        if product.stock_quantity < item.quantity {
            return Err(StatusCode::CONFLICT); // Out of stock
        }

        let subtotal = product.price * Decimal::from(item.quantity);
        total_amount += subtotal;

        // Deduct stock
        sqlx::query!(
            "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
            item.quantity, item.product_id
        )
        .execute(&mut *tx)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

        // Create Order Item
        sqlx::query!(
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES ($1, $2, $3, $4, $5)",
            order_id, item.product_id, item.quantity, product.price, subtotal
        )
        .execute(&mut *tx)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }

    // 3. Update Order Total
    sqlx::query!(
        "UPDATE orders SET total_amount = $1 WHERE id = $2",
        total_amount, order_id
    )
    .execute(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Commit transaction
    tx.commit().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(OrderResponse {
        id: order_id,
        total_amount,
        status: OrderStatus::Pending,
    }))
}
