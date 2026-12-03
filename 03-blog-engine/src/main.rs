mod config;
mod db;
mod models;
mod repositories;
mod routes;
mod services;
mod utils;

use config::Config;
use db::create_pool;
use repositories::PostRepository;
use routes::post_routes;
use services::PostService;
use axum::Router;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() {
    let config = Config::from_env().expect("Failed to load config");
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env()
            .unwrap_or_else(|_| config.log_level.clone().into()))
        .with(tracing_subscriber::fmt::layer())
        .init();
    
    let pool = create_pool(&config.database_url).await.expect("Failed to create pool");
    sqlx::migrate!("./migrations").run(&pool).await.expect("Failed to run migrations");
    
    let post_repo = Arc::new(PostRepository::new(pool));
    let post_service = Arc::new(PostService::new(post_repo));
    
    let app = Router::new()
        .merge(post_routes(post_service))
        .layer(CorsLayer::new().allow_origin(Any).allow_methods(Any))
        .layer(TraceLayer::new_for_http());
    
    let addr = config.server_address();
    tracing::info!("✅ Blog Engine running on http://{}", addr);
    tracing::info!("  GET /posts/:id/with-author - Post with author (1 JOIN query)");
    tracing::info!("  GET /posts/:id/with-comments - Post with comments (2 queries, no N+1)");
    
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
