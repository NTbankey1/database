//! Error handling module
//! 
//! Defines application-wide error types and HTTP response mapping.
//! 
//! Error handling strategy:
//! 1. Repository returns sqlx::Error
//! 2. Service converts to AppError
//! 3. Handler propagates AppError
//! 4. Axum converts AppError -> HTTP response (via IntoResponse)

use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

/// Application error type
/// 
/// Centralized error handling - all errors flow through this type.
/// 
/// Benefits:
/// - Type-safe error handling
/// - Consistent error responses
/// - Easy to add new error types
/// - Automatic HTTP status code mapping
/// 
/// Derives:
/// - Error: Implement std::error::Error
/// - Debug: For logging
#[derive(Error, Debug)]
pub enum AppError {
    /// Database operation failed
    /// 
    /// Wraps sqlx::Error.
    /// #[from] attribute auto-implements From<sqlx::Error> for AppError.
    /// 
    /// This allows using ? operator:
    /// ```
    /// let user = sqlx::query!(...).await?;  // auto converts sqlx::Error -> AppError
    /// ```
    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),
    
    /// Resource not found
    /// 
    /// Used when:
    /// - User ID doesn't exist
    /// - Email not found
    /// 
    /// Maps to: 404 Not Found
    #[error("Not found: {0}")]
    NotFound(String),
    
    /// Validation error
    /// 
    /// Used when:
    /// - Invalid email format
    /// - Password too short
    /// - Required field missing
    /// 
    /// Maps to: 400 Bad Request
    #[error("Validation error: {0}")]
    ValidationError(String),
    
    /// Conflict error
    /// 
    /// Used when:
    /// - Email already exists (unique constraint)
    /// - Concurrent modification
    /// 
    /// Maps to: 409 Conflict
    #[error("Conflict: {0}")]
    Conflict(String),
    
    /// Internal server error
    /// 
    /// Used when:
    /// - Unexpected errors
    /// - Password hashing failure
    /// - System errors
    /// 
    /// Maps to: 500 Internal Server Error
    #[error("Internal error: {0}")]
    InternalError(String),
}

/// Implement IntoResponse for AppError
/// 
/// This trait allows Axum to automatically convert AppError into HTTP response.
/// 
/// Handler can just return Result<T, AppError>:
/// ```rust
/// async fn handler() -> Result<Json<User>, AppError> {
///     let user = service.get_user(id).await?;  // If error, Axum calls into_response()
///     Ok(Json(user))
/// }
/// ```
impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        // Map error type to HTTP status code and message
        let (status, error_message) = match self {
            // 404 Not Found
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            
            // 400 Bad Request
            AppError::ValidationError(msg) => (StatusCode::BAD_REQUEST, msg),
            
            // 409 Conflict
            AppError::Conflict(msg) => (StatusCode::CONFLICT, msg),
            
            // 500 Internal Server Error
            AppError::InternalError(msg) => {
                // Log internal errors (don't expose internals to client)
                tracing::error!("Internal error: {}", msg);
                (StatusCode::INTERNAL_SERVER_ERROR, "Internal server error".to_string())
            }
            
            // 500 Internal Server Error (database)
            AppError::DatabaseError(ref e) => {
                // Log full error
                tracing::error!("Database error: {:?}", e);
                
                // Check for specific database errors
                match e {
                    // RowNotFound -> treat as NotFound
                    sqlx::Error::RowNotFound => {
                        (StatusCode::NOT_FOUND, "Resource not found".to_string())
                    }
                    // Other database errors -> hide details from client
                    _ => {
                        (StatusCode::INTERNAL_SERVER_ERROR, "Internal server error".to_string())
                    }
                }
            }
        };
        
        // Create JSON error response
        let body = Json(json!({
            "error": error_message,
        }));
        
        // Return tuple (status, body) as response
        (status, body).into_response()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_error_messages() {
        let not_found = AppError::NotFound("User not found".to_string());
        assert_eq!(not_found.to_string(), "Not found: User not found");
        
        let validation = AppError::ValidationError("Invalid email".to_string());
        assert_eq!(validation.to_string(), "Validation error: Invalid email");
    }
    
    #[tokio::test]
    async fn test_into_response() {
        let error = AppError::NotFound("Resource not found".to_string());
        let response = error.into_response();
        
        assert_eq!(response.status(), StatusCode::NOT_FOUND);
    }
}
