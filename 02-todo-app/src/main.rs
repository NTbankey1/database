//! Todo App - State Management & Filtering

mod config;
mod db;
mod models;
mod repositories;
mod routes;
mod services;
mod utils;

use crate::config::Config;
use crate::db::create_pool;
use crate::repositories::TodoRepository;
use crate::routes::todo_routes;
use crate::services::TodoService;
use axum::Router;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() {
    let config = Config::from_env()
        .expect("Failed to load configuration");
    
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| config.log_level.clone().into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();
    
    tracing::info!("Starting Todo App API");
    
    let pool = create_pool(&config.database_url)
        .await
        .expect("Failed to create database pool");
    
    tracing::info!("Running database migrations");
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Failed to run migrations");
    
    let todo_repository = Arc::new(TodoRepository::new(pool.clone()));
    let todo_service = Arc::new(TodoService::new(todo_repository));
    let app = create_app(todo_service);
    
    let server_address = config.server_address();
    tracing::info!("Server starting on http://{}", server_address);
    
    let listener = tokio::net::TcpListener::bind(&server_address)
        .await
        .unwrap_or_else(|_| panic!("Failed to bind to {}", server_address));
    
    tracing::info!("✅ Server running on http://{}", server_address);
    tracing::info!("API endpoints:");
    tracing::info!("  POST   /todos       - Create todo");
    tracing::info!("  GET    /todos       - List todos (supports filtering)");
    tracing::info!("  GET    /todos/:id   - Get todo by ID");
    tracing::info!("  PUT    /todos/:id   - Update todo");
    tracing::info!("  DELETE /todos/:id   - Delete todo");
    
    axum::serve(listener, app).await.expect("Server failed");
}

fn create_app(todo_service: Arc<TodoService>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);
    
    Router::new()
        .merge(todo_routes(todo_service))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
}
