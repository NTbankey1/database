//! Models module
//! 
//! Defines domain models and DTOs (Data Transfer Objects):
//! - User: Database entity
//! - CreateUserDto: Input for creating user
//! - UpdateUserDto: Input for updating user
//! - UserResponse: Output for API responses

pub mod user;

// Re-export for convenience
pub use user::{CreateUserDto, UpdateUserDto, User, UserResponse};
