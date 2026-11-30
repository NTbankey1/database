//! CRUD User API - Main application entry point
//! 
//! This is a comprehensive example of Rust + PostgreSQL backend development.
//! 
//! Architecture:
//! - Layered architecture (Routes -> Services -> Repositories -> Database)
//! - Dependency injection via Arc
//! - Centralized error handling
//! - Type-safe database queries (sqlx)
//! 
//! Learning objectives:
//! - Understand Rust ownership & borrowing in backend context
//! - Master async/await patterns
//! - Learn database design & optimization
//! - Apply production-ready patterns

// Module declarations
mod config;
mod db;
mod models;
mod repositories;
mod routes;
mod services;
mod utils;

use crate::config::Config;
use crate::db::create_pool;
use crate::repositories::UserRepository;
use crate::routes::user_routes;
use crate::services::UserService;
use axum::Router;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

/// Main application entry point
/// 
/// Flow:
/// 1. Load configuration (environment variables)
/// 2. Setup tracing/logging
/// 3. Create database connection pool
/// 4. Run database migrations
/// 5. Setup dependency injection (repositories, services)
/// 6. Create Axum router
/// 7. Start HTTP server
/// 
/// #[tokio::main] macro:
/// - Transforms async main into synchronous entry point
/// - Creates tokio runtime (multi-threaded by default)
/// - Runs async code on runtime
#[tokio::main]
async fn main() {
    // 1. Load configuration from environment variables
    let config = Config::from_env()
        .expect("Failed to load configuration. Make sure .env file exists or env vars are set.");
    
    // 2. Initialize tracing/logging
    // Uses RUST_LOG environment variable for log level filtering
    // Format: level (module=level, ...)
    // Example: RUST_LOG=debug,sqlx=warn (debug for app, warn for sqlx)
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| config.log_level.clone().into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();
    
    tracing::info!("Starting CRUD User API");
    tracing::info!("Configuration loaded: {:?}", config);
    
    // 3. Create database connection pool
    // Arc not needed here - PgPool already implements Clone (wraps Arc internally)
    let pool = create_pool(&config.database_url)
        .await
        .expect("Failed to create database pool. Check DATABASE_URL and database is running.");
    
    // 4. Run database migrations
    // Applies all pending migrations in ./migrations/ directory
    // Important: Run this before starting server to ensure schema is up-to-date
    tracing::info!("Running database migrations");
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Failed to run migrations. Check migration SQL files.");
    tracing::info!("Database migrations completed successfully");
    
    // 5. Setup dependency injection
    // Pattern: Create dependencies bottom-up (Repository -> Service -> Router)
    
    // 5a. Create repository (data access layer)
    // Wrap in Arc for shared ownership across async tasks
    let user_repository = Arc::new(UserRepository::new(pool.clone()));
    
    // 5b. Create service (business logic layer)
    // Inject repository dependency
    let user_service = Arc::new(UserService::new(user_repository));
    
    // 6. Create Axum router
    let app = create_app(user_service);
    
    // 7. Start HTTP server
    let server_address = config.server_address();
    tracing::info!("Server starting on http://{}", server_address);
    
    let listener = tokio::net::TcpListener::bind(&server_address)
        .await
        .unwrap_or_else(|_| panic!("Failed to bind to {}", server_address));
    
    tracing::info!("✅ Server running on http://{}", server_address);
    tracing::info!("API documentation:");
    tracing::info!("  POST   /users       - Create user");
    tracing::info!("  GET    /users       - List all users");
    tracing::info!("  GET    /users/:id   - Get user by ID");
    tracing::info!("  PUT    /users/:id   - Update user");
    tracing::info!("  DELETE /users/:id   - Delete user");
    
    axum::serve(listener, app)
        .await
        .expect("Server failed");
}

/// Create Axum application with all routes and middleware
/// 
/// Middleware stack (executed in order):
/// 1. CORS - Allow cross-origin requests
/// 2. TraceLayer - Request/response logging
/// 3. User routes
/// 
/// # Arguments
/// * `user_service` - User service for handling business logic
/// 
/// # Returns
/// Configured Axum Router ready to serve
fn create_app(user_service: Arc<UserService>) -> Router {
    // Create CORS layer
    // For production: Configure allowed origins, methods, headers
    let cors = CorsLayer::new()
        .allow_origin(Any)  // ⚠️ Production: Specify exact origins
        .allow_methods(Any)
        .allow_headers(Any);
    
    // Build router with all routes
    Router::new()
        // Mount user routes at root
        .merge(user_routes(user_service))
        // Add middleware layers
        .layer(cors)  // CORS must be outer layer
        .layer(TraceLayer::new_for_http())  // Request tracing
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_app_creation() {
        // Just verify app compiles and can be created
        // Full integration tests would require test database
    }
}
