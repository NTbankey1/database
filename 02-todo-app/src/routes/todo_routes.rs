//! Todo routes - HTTP handlers with filtering support

use crate::models::{CreateTodoDto, TodoFilter, TodoResponse, UpdateTodoDto};
use crate::services::TodoService;
use crate::utils::error::AppError;
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{delete, get, post, put},
    Json, Router,
};
use std::sync::Arc;
use uuid::Uuid;
use validator::Validate;

pub fn todo_routes(service: Arc<TodoService>) -> Router {
    Router::new()
        .route("/todos", post(create_todo))
        .route("/todos", get(list_todos))
        .route("/todos/:id", get(get_todo))
        .route("/todos/:id", put(update_todo))
        .route("/todos/:id", delete(delete_todo))
        .with_state(service)
}

async fn create_todo(
    State(service): State<Arc<TodoService>>,
    Json(dto): Json<CreateTodoDto>,
) -> Result<(StatusCode, Json<TodoResponse>), AppError> {
    dto.validate()
        .map_err(|e| AppError::ValidationError(format!("Validation failed: {}", e)))?;
    
    let todo = service.create_todo(dto).await?;
    Ok((StatusCode::CREATED, Json(TodoResponse::from(todo))))
}

async fn get_todo(
    State(service): State<Arc<TodoService>>,
    Path(id): Path<Uuid>,
) -> Result<Json<TodoResponse>, AppError> {
    let todo = service.get_todo(id).await?;
    Ok(Json(TodoResponse::from(todo)))
}

async fn list_todos(
    State(service): State<Arc<TodoService>>,
    Query(filter): Query<TodoFilter>,
) -> Result<Json<Vec<TodoResponse>>, AppError> {
    let todos = service.list_todos(filter).await?;
    let responses: Vec<TodoResponse> = todos.into_iter().map(TodoResponse::from).collect();
    Ok(Json(responses))
}

async fn update_todo(
    State(service): State<Arc<TodoService>>,
    Path(id): Path<Uuid>,
    Json(dto): Json<UpdateTodoDto>,
) -> Result<Json<TodoResponse>, AppError> {
    dto.validate()
        .map_err(|e| AppError::ValidationError(format!("Validation failed: {}", e)))?;
    
    let todo = service.update_todo(id, dto).await?;
    Ok(Json(TodoResponse::from(todo)))
}

async fn delete_todo(
    State(service): State<Arc<TodoService>>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    service.delete_todo(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
