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

pub struct AppState {
    pool: PgPool,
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

    let state = Arc::new(AppState { pool });

    let app = Router::new()
        .route("/search", get(handlers::search_documents))
        .route("/seed", post(handlers::seed_data))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = format!("{}:{}", config.server_host, config.server_port);
    tracing::info!("Listening on {}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
