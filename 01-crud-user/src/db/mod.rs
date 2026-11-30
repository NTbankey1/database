//! Database module
//! 
//! Exports database-related functionality:
//! - Connection pool creation
//! - Pool configuration

pub mod connection;

// Re-export for convenience
pub use connection::create_pool;
