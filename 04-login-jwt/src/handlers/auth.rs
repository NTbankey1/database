use axum::{extract::State, Json, Extension};
use std::sync::Arc;
use crate::AppState;
use crate::models::{RegisterRequest, LoginRequest, AuthResponse, User, UserRole, Claims};
use crate::utils::{auth, error::AppError};

pub async fn register(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<RegisterRequest>,
) -> Result<Json<AuthResponse>, AppError> {
    let password_hash = auth::hash_password(&payload.password)?;
    
    let user = sqlx::query_as!(
        User,
        r#"INSERT INTO users (username, email, password_hash, role)
           VALUES ($1, $2, $3, $4)
           RETURNING id, username, email, password_hash, role as "role: UserRole""#,
        payload.username, payload.email, password_hash, UserRole::User as UserRole
    )
    .fetch_one(&state.pool)
    .await
    .map_err(|e| {
        if e.to_string().contains("unique constraint") {
            AppError::Conflict("Username or email already exists".to_string())
        } else {
            AppError::DatabaseError(e)
        }
    })?;

    let token = auth::create_jwt(user.id, user.role.clone(), &state.config.jwt_secret)?;
    Ok(Json(AuthResponse { token, user }))
}

pub async fn login(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<AuthResponse>, AppError> {
    let user = sqlx::query_as!(
        User,
        r#"SELECT id, username, email, password_hash, role as "role: UserRole" FROM users WHERE email = $1"#,
        payload.email
    )
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::AuthError("Invalid credentials".to_string()))?;

    if !auth::verify_password(&payload.password, &user.password_hash)? {
        return Err(AppError::AuthError("Invalid credentials".to_string()));
    }

    let token = auth::create_jwt(user.id, user.role.clone(), &state.config.jwt_secret)?;
    Ok(Json(AuthResponse { token, user }))
}

pub async fn me(
    Extension(claims): Extension<Claims>,
    State(state): State<Arc<AppState>>,
) -> Result<Json<User>, AppError> {
    let user = sqlx::query_as!(
        User,
        r#"SELECT id, username, email, password_hash, role as "role: UserRole" FROM users WHERE id = $1"#,
        claims.sub
    )
    .fetch_one(&state.pool)
    .await?;
    Ok(Json(user))
}
