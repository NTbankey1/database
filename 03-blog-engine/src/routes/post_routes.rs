use crate::models::{CreatePostDto, PostResponse, UpdatePostDto, PostWithAuthor, PostWithComments};
use crate::services::PostService;
use crate::utils::AppError;
use axum::{extract::{Path, State}, http::StatusCode, routing::{get, post, put, delete}, Json, Router};
use std::sync::Arc;
use uuid::Uuid;
use validator::Validate;

pub fn post_routes(service: Arc<PostService>) -> Router {
    Router::new()
        .route("/posts", post(create_post))
        .route("/posts", get(list_posts))
        .route("/posts/:id", get(get_post))
        .route("/posts/:id/with-author", get(get_post_with_author))
        .route("/posts/:id/with-comments", get(get_post_with_comments))
        .route("/posts/:id", put(update_post))
        .route("/posts/:id", delete(delete_post))
        .with_state(service)
}

async fn create_post(
    State(service): State<Arc<PostService>>,
    Json(dto): Json<CreatePostDto>,
) -> Result<(StatusCode, Json<PostResponse>), AppError> {
    dto.validate().map_err(|e| AppError::ValidationError(e.to_string()))?;
    // TODO: Get user_id from auth - hardcoded for demo
    let user_id = Uuid::parse_str("00000000-0000-0000-0000-000000000000").unwrap();
    let post = service.create_post(user_id, dto).await?;
    Ok((StatusCode::CREATED, Json(post.into())))
}

async fn get_post(State(service): State<Arc<PostService>>, Path(id): Path<Uuid>) -> Result<Json<PostResponse>, AppError> {
    Ok(Json(service.get_post(id).await?.into()))
}

async fn get_post_with_author(State(service): State<Arc<PostService>>, Path(id): Path<Uuid>) -> Result<Json<PostWithAuthor>, AppError> {
    Ok(Json(service.get_post_with_author(id).await?))
}

async fn get_post_with_comments(State(service): State<Arc<PostService>>, Path(id): Path<Uuid>) -> Result<Json<PostWithComments>, AppError> {
    Ok(Json(service.get_post_with_comments(id).await?))
}

async fn list_posts(State(service): State<Arc<PostService>>) -> Result<Json<Vec<PostResponse>>, AppError> {
    let posts = service.list_posts().await?;
    Ok(Json(posts.into_iter().map(|p| p.into()).collect()))
}

async fn update_post(State(service): State<Arc<PostService>>, Path(id): Path<Uuid>, Json(dto): Json<UpdatePostDto>) -> Result<Json<PostResponse>, AppError> {
    dto.validate().map_err(|e| AppError::ValidationError(e.to_string()))?;
    Ok(Json(service.update_post(id, dto).await?.into()))
}

async fn delete_post(State(service): State<Arc<PostService>>, Path(id): Path<Uuid>) -> Result<StatusCode, AppError> {
    service.delete_post(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
