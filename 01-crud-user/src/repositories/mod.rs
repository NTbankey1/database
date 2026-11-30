//! Repositories module
//! 
//! Data access layer - handles all database operations.
//! Repositories encapsulate SQL queries and database interactions.

pub mod user_repository;

// Re-export for convenience
pub use user_repository::UserRepository;
