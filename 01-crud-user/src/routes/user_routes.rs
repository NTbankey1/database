//! User routes - HTTP handlers
//! 
//! Trách nhiệm:
//! - Define API endpoints (POST /users, GET /users/:id, etc.)
//! - Parse HTTP requests
//! - Call service layer
//! - Return HTTP responses
//! 
//! KHÔNG làm:
//! - Business logic
//! - Database queries
//! - Password hashing

use crate::models::{CreateUserDto, UpdateUserDto, UserResponse};
use crate::services::UserService;
use crate::utils::error::AppError;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{delete, get, post, put},
    Json, Router,
};
use std::sync::Arc;
use uuid::Uuid;
use validator::Validate;

/// Create user routes
/// 
/// Defines all user-related endpoints:
/// - POST   /users       - Create new user
/// - GET    /users       - List all users
/// - GET    /users/:id   - Get user by ID
/// - PUT    /users/:id   - Update user
/// - DELETE /users/:id   - Delete user
/// 
/// # Arguments
/// * `service` - User service for business logic
/// 
/// # Returns
/// Router with all user endpoints configured
pub fn user_routes(service: Arc<UserService>) -> Router {
    Router::new()
        // Create user
        .route("/users", post(create_user))
        // List users
        .route("/users", get(list_users))
        // Get user by ID
        .route("/users/:id", get(get_user))
        // Update user
        .route("/users/:id", put(update_user))
        // Delete user
        .route("/users/:id", delete(delete_user))
        // Add service to route state
        .with_state(service)
}

/// Create user handler
/// 
/// Endpoint: POST /users
/// Request body:
/// ```json
/// {
///   "email": "user@example.com",
///   "password": "password123",
///   "full_name": "John Doe"
/// }
/// ```
/// 
/// Response: 201 Created
/// ```json
/// {
///   "id": "550e8400-e29b-41d4-a716-446655440000",
///   "email": "user@example.com",
///   "full_name": "John Doe",
///   "created_at": "2024-01-15T10:30:00Z"
/// }
/// ```
/// 
/// Errors:
/// - 400 Bad Request: Invalid input (validation failed)
/// - 409 Conflict: Email already exists
/// - 500 Internal Server Error: Server error
async fn create_user(
    State(service): State<Arc<UserService>>,
    Json(dto): Json<CreateUserDto>,
) -> Result<(StatusCode, Json<UserResponse>), AppError> {
    // Validate input (validator crate)
    // Checks: email format, password length, full_name length
    dto.validate()
        .map_err(|e| AppError::ValidationError(format!("Validation failed: {}", e)))?;
    
    // Call service
    let user = service.create_user(dto).await?;
    
    // Convert to response (hides password_hash)
    let response = UserResponse::from(user);
    
    // Return 201 Created
    Ok((StatusCode::CREATED, Json(response)))
}

/// Get user by ID handler
/// 
/// Endpoint: GET /users/:id
/// 
/// Path parameter:
/// - id: UUID of user
/// 
/// Response: 200 OK
/// ```json
/// {
///   "id": "550e8400-...",
///   "email": "user@example.com",
///   "full_name": "John Doe",
///   "created_at": "2024-01-15T10:30:00Z"
/// }
/// ```
/// 
/// Errors:
/// - 400 Bad Request: Invalid UUID format
/// - 404 Not Found: User doesn't exist
/// - 500 Internal Server Error: Server error
async fn get_user(
    State(service): State<Arc<UserService>>,
    Path(id): Path<Uuid>,
) -> Result<Json<UserResponse>, AppError> {
    // Path extractor auto-parses UUID
    // Returns 400 if invalid UUID format
    
    let user = service.get_user(id).await?;
    let response = UserResponse::from(user);
    
    Ok(Json(response))
}

/// List all users handler
/// 
/// Endpoint: GET /users
/// 
/// Response: 200 OK
/// ```json
/// [
///   {
///     "id": "550e8400-...",
///     "email": "user1@example.com",
///     "full_name": "John Doe",
///     "created_at": "2024-01-15T10:30:00Z"
///   },
///   {
///     "id": "660e8400-...",
///     "email": "user2@example.com",
///     "full_name": "Jane Smith",
///     "created_at": "2024-01-14T09:20:00Z"
///   }
/// ]
/// ```
/// 
/// ⚠️ For production: Add pagination query parameters
/// Example: GET /users?limit=10&cursor=2024-01-15T10:30:00Z
async fn list_users(
    State(service): State<Arc<UserService>>,
) -> Result<Json<Vec<UserResponse>>, AppError> {
    let users = service.list_users().await?;
    
    // Convert all users to responses
    let responses: Vec<UserResponse> = users.into_iter()
        .map(UserResponse::from)
        .collect();
    
    Ok(Json(responses))
}

/// Update user handler
/// 
/// Endpoint: PUT /users/:id
/// Request body:
/// ```json
/// {
///   "email": "newemail@example.com",
///   "full_name": "New Name"
/// }
/// ```
/// 
/// All fields optional - only update provided fields.
/// 
/// Response: 200 OK
/// ```json
/// {
///   "id": "550e8400-...",
///   "email": "newemail@example.com",
///   "full_name": "New Name",
///   "created_at": "2024-01-15T10:30:00Z"
/// }
/// ```
/// 
/// Errors:
/// - 400 Bad Request: Invalid input
/// - 404 Not Found: User doesn't exist
/// - 409 Conflict: New email already exists
/// - 500 Internal Server Error: Server error
async fn update_user(
    State(service): State<Arc<UserService>>,
    Path(id): Path<Uuid>,
    Json(dto): Json<UpdateUserDto>,
) -> Result<Json<UserResponse>, AppError> {
    // Validate input
    dto.validate()
        .map_err(|e| AppError::ValidationError(format!("Validation failed: {}", e)))?;
    
    let user = service.update_user(id, dto).await?;
    let response = UserResponse::from(user);
    
    Ok(Json(response))
}

/// Delete user handler
/// 
/// Endpoint: DELETE /users/:id
/// 
/// Response: 204 No Content (empty body)
/// 
/// Errors:
/// - 400 Bad Request: Invalid UUID
/// - 404 Not Found: User doesn't exist
/// - 500 Internal Server Error: Server error
async fn delete_user(
    State(service): State<Arc<UserService>>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    service.delete_user(id).await?;
    
    // Return 204 No Content (successful deletion, no body)
    Ok(StatusCode::NO_CONTENT)
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::{Request, StatusCode};
    use tower::ServiceExt; // for `oneshot`
    
    // Note: Full integration tests would require test database
    // These are just structure tests
    
    #[test]
    fn test_routes_structure() {
        // Just verify routes compile and structure is correct
        // Real tests need database setup
    }
}
