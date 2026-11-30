//! User model and DTOs
//! 
//! Defines:
//! - User: Domain entity (maps to database table)
//! - CreateUserDto: Input for creating new user
//! - UpdateUserDto: Input for updating existing user
//! - UserResponse: Output for API responses (hides sensitive data)

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use validator::Validate;

/// User domain entity
/// 
/// Maps directly to `users` table in database.
/// Contains all fields including sensitive data (password_hash).
/// 
/// Derives:
/// - Debug: For logging (be careful - contains password_hash!)
/// - Clone: For ownership flexibility
/// - Serialize: Convert to JSON
/// - Deserialize: Parse from JSON
/// - sqlx::FromRow: Auto-mapping from database rows
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    /// Unique identifier (UUID v4)
    pub id: Uuid,
    
    /// Email address (unique, used for login)
    pub email: String,
    
    /// Hashed password (Argon2id)
    /// ⚠️ NEVER send this to client!
    pub password_hash: String,
    
    /// User's full display name
    pub full_name: String,
    
    /// Timestamp when user was created (UTC)
    pub created_at: DateTime<Utc>,
    
    /// Timestamp when user was last updated (UTC)
    pub updated_at: DateTime<Utc>,
}

/// DTO for creating new user
/// 
/// Used for:
/// - Input validation
/// - API request deserialization
/// - Separating input from domain model
/// 
/// Validation rules:
/// - email: Must be valid email format
/// - password: Must be at least 8 characters
/// - full_name: Must be 1-100 characters
/// 
/// Why separate from User?
/// 1. Input có password (plain text), User có password_hash
/// 2. Input không có id, created_at, updated_at (auto-generated)
/// 3. Validation rules chỉ apply cho input
#[derive(Debug, Deserialize, Validate)]
pub struct CreateUserDto {
    /// Email address
    #[validate(email(message = "Invalid email format"))]
    pub email: String,
    
    /// Plain text password (will be hashed before storing)
    #[validate(length(
        min = 8,
        message = "Password must be at least 8 characters"
    ))]
    pub password: String,
    
    /// User's full name
    #[validate(length(
        min = 1,
        max = 100,
        message = "Full name must be between 1 and 100 characters"
    ))]
    pub full_name: String,
}

/// DTO for updating existing user
/// 
/// All fields optional - client sends only what they want to update.
/// 
/// Example:
/// - Update only email: { "email": "new@example.com" }
/// - Update only name: { "full_name": "New Name" }
/// - Update both: { "email": "new@example.com", "full_name": "New Name" }
#[derive(Debug, Deserialize, Validate)]
pub struct UpdateUserDto {
    /// Optional new email
    #[validate(email(message = "Invalid email format"))]
    pub email: Option<String>,
    
    /// Optional new full name
    #[validate(length(
        min = 1,
        max = 100,
        message = "Full name must be between 1 and 100 characters"
    ))]
    pub full_name: Option<String>,
}

/// DTO for API responses
/// 
/// Differences from User:
/// - ❌ NO password_hash - security!
/// - ✅ Only public fields
/// 
/// Why separate?
/// 1. Security: Never accidentally expose password_hash
/// 2. API evolution: Can change response format without changing domain model
/// 3. Clarity: Explicit về public API contract
#[derive(Debug, Serialize)]
pub struct UserResponse {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub created_at: DateTime<Utc>,
}

/// Convert User -> UserResponse
/// 
/// Implementation of From trait cho convenient conversion.
/// Drops password_hash, keeps only safe fields.
impl From<User> for UserResponse {
    fn from(user: User) -> Self {
        Self {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_user_response_from_user() {
        let user = User {
            id: Uuid::new_v4(),
            email: "test@example.com".to_string(),
            password_hash: "hashed_password".to_string(),
            full_name: "Test User".to_string(),
            created_at: Utc::now(),
            updated_at: Utc::now(),
        };
        
        let response: UserResponse = user.into();
        
        assert_eq!(response.email, "test@example.com");
        assert_eq!(response.full_name, "Test User");
        // password_hash không có trong response
    }
    
    #[test]
    fn test_create_user_dto_validation() {
        use validator::Validate;
        
        // Valid DTO
        let valid_dto = CreateUserDto {
            email: "test@example.com".to_string(),
            password: "password123".to_string(),
            full_name: "Test User".to_string(),
        };
        assert!(valid_dto.validate().is_ok());
        
        // Invalid email
        let invalid_email = CreateUserDto {
            email: "not-an-email".to_string(),
            password: "password123".to_string(),
            full_name: "Test User".to_string(),
        };
        assert!(invalid_email.validate().is_err());
        
        // Password too short
        let short_password = CreateUserDto {
            email: "test@example.com".to_string(),
            password: "short".to_string(),
            full_name: "Test User".to_string(),
        };
        assert!(short_password.validate().is_err());
    }
}
