//! Services module
//! 
//! Business logic layer - orchestrates between handlers and repositories.

pub mod user_service;

// Re-export for convenience
pub use user_service::UserService;
