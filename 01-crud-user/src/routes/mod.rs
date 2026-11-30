//! Routes module
//! 
//! HTTP layer - defines API endpoints and handlers.

pub mod user_routes;

// Re-export for convenience
pub use user_routes::user_routes;
