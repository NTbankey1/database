use axum::{
    extract::State,
    response::sse::{Event, Sse},
    Json, http::StatusCode,
};
use std::sync::Arc;
use crate::AppState;
use crate::models::{CreateNotificationRequest, Notification};
use futures::stream::{self, Stream};
use tokio_stream::StreamExt;
use std::convert::Infallible;
use tokio::sync::broadcast;

pub async fn create_notification(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateNotificationRequest>,
) -> Result<StatusCode, StatusCode> {
    sqlx::query!(
        "INSERT INTO notifications (message) VALUES ($1)",
        payload.message
    )
    .execute(&state.pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(StatusCode::CREATED)
}

pub async fn sse_handler(
    State(state): State<Arc<AppState>>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let mut rx = state.tx.subscribe();

    let stream = stream::unfold(rx, |mut rx| async move {
        match rx.recv().await {
            Ok(msg) => {
                let event = Event::default().data(msg);
                Some((Ok(event), rx))
            }
            Err(_) => None,
        }
    });

    Sse::new(stream).keep_alive(axum::response::sse::KeepAlive::default())
}
