mod config;
mod db;
mod handlers;
mod models;

use axum::{routing::{get, post}, Router};
use std::sync::Arc;
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};
use config::Config;
use sqlx::PgPool;
use tokio::sync::broadcast;
use sqlx::postgres::PgListener;

pub struct AppState {
    pool: PgPool,
    tx: broadcast::Sender<String>,
}

#[tokio::main]
async fn main() {
    let config = Config::from_env().expect("Failed to load config");
    
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env()
            .unwrap_or_else(|_| "info".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let pool = db::create_pool(&config.database_url).await.expect("Failed to create pool");
    sqlx::migrate!("./migrations").run(&pool).await.expect("Failed to run migrations");

    // Broadcast channel for SSE
    let (tx, _rx) = broadcast::channel(100);
    let state = Arc::new(AppState { pool: pool.clone(), tx: tx.clone() });

    // Spawn Listener Task
    let pool_clone = pool.clone();
    let tx_clone = tx.clone();
    tokio::spawn(async move {
        let mut listener = PgListener::connect_with(&pool_clone).await.unwrap();
        listener.listen("notifications").await.unwrap();
        tracing::info!("Listening for notifications...");

        loop {
            while let Some(notification) = listener.try_recv().await.unwrap() {
                let payload = notification.payload();
                tracing::info!("Received notification: {}", payload);
                let _ = tx_clone.send(payload.to_string());
            }
        }
    });

    let app = Router::new()
        .route("/notifications", post(handlers::create_notification))
        .route("/events", get(handlers::sse_handler))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = format!("{}:{}", config.server_host, config.server_port);
    tracing::info!("Listening on {}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
