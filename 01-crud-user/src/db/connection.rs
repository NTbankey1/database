//! Database connection pool module
//! 
//! Trách nhiệm:
//! - Create và configure PostgreSQL connection pool
//! - Handle connection errors
//! - Setup pool parameters (size, timeouts)
//! 
//! Connection pooling là critical cho performance:
//! - Reuse connections thay vì create mới mỗi request
//! - Connect DB mất ~50-100ms, query chỉ ~1-5ms
//! - Pool giữ connections warm và ready

use sqlx::{postgres::PgPoolOptions, PgPool};
use std::time::Duration;

/// Create PostgreSQL connection pool
/// 
/// Pool configuration:
/// - max_connections: 20 - Maximum concurrent connections
///   * PostgreSQL default: 100 total connections
///   * Leave room cho other services/admin (100 - 20 = 80 available)
/// - min_connections: 5 - Keep 5 connections warm
///   * Trade-off: Memory vs startup latency
///   * Warm connections = ready immediately
/// - acquire_timeout: 30s - Wait max 30s for available connection
///   * Prevents indefinite hangs
///   * Return error nếu pool exhausted
/// - idle_timeout: 10 minutes - Close idle connections
///   * Free resources when not needed
///   * Auto-reconnect when needed
/// 
/// # Arguments
/// * `database_url` - PostgreSQL connection string
///   Format: postgres://user:password@host:port/database
/// 
/// # Returns
/// Configured PgPool ready to use
/// 
/// # Errors
/// Returns sqlx::Error nếu:
/// - Cannot connect to database
/// - Invalid connection string
/// - Authentication failure
pub async fn create_pool(database_url: &str) -> Result<PgPool, sqlx::Error> {
    tracing::info!("Creating database connection pool");
    
    let pool = PgPoolOptions::new()
        // Maximum connections in pool
        // Calculation: (total_db_connections - reserved) / num_app_instances
        // Example: (100 - 3) / 2 instances = ~48, set to 20 for safety
        .max_connections(20)
        
        // Minimum idle connections to keep warm
        // Trade-off:
        // - Too low: Cold starts (need to connect)
        // - Too high: Wasted resources
        .min_connections(5)
        
        // Timeout waiting for connection from pool
        // If all connections busy, wait this long before error
        .acquire_timeout(Duration::from_secs(30))
        
        // Close idle connections after this duration
        // Balance: Keep warm vs free resources
        .idle_timeout(Duration::from_secs(600)) // 10 minutes
        
        // Connect to database
        .connect(database_url)
        .await?;
    
    tracing::info!(
        "Database connection pool created successfully with {} min connections, {} max connections",
        5, 20
    );
    
    Ok(pool)
}

// Test helper: Create in-memory pool for tests
#[cfg(test)]
pub async fn create_test_pool() -> PgPool {
    // For integration tests, use real database
    // Set TEST_DATABASE_URL environment variable
    let database_url = std::env::var("TEST_DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@localhost/test_db".to_string());
    
    create_pool(&database_url)
        .await
        .expect("Failed to create test pool")
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[tokio::test]
    #[ignore] // Ignore by default (requires database)
    async fn test_create_pool() {
        // This test requires a running PostgreSQL instance
        // Run with: cargo test -- --ignored
        
        let database_url = std::env::var("TEST_DATABASE_URL")
            .expect("TEST_DATABASE_URL must be set for integration tests");
        
        let pool = create_pool(&database_url).await;
        assert!(pool.is_ok());
        
        if let Ok(pool) = pool {
            // Test pool can execute query
            let result = sqlx::query("SELECT 1")
                .fetch_one(&pool)
                .await;
            assert!(result.is_ok());
        }
    }
}
