use axum::{extract::{State, Query}, Json, http::StatusCode};
use std::sync::Arc;
use crate::AppState;
use crate::models::{FeedRequest, FeedResponse, Post};
use base64::{Engine as _, engine::general_purpose};
use chrono::{DateTime, Utc};
use uuid::Uuid;

pub async fn get_feed(
    State(state): State<Arc<AppState>>,
    Query(params): Query<FeedRequest>,
) -> Result<Json<FeedResponse>, StatusCode> {
    let limit = params.limit.unwrap_or(20).min(100);
    
    // Decode cursor
    let (last_created_at, last_id) = if let Some(cursor) = params.cursor {
        let decoded = general_purpose::STANDARD
            .decode(cursor)
            .map_err(|_| StatusCode::BAD_REQUEST)?;
        let s = String::from_utf8(decoded).map_err(|_| StatusCode::BAD_REQUEST)?;
        let parts: Vec<&str> = s.split(',').collect();
        if parts.len() != 2 {
            return Err(StatusCode::BAD_REQUEST);
        }
        let dt = DateTime::parse_from_rfc3339(parts[0])
            .map_err(|_| StatusCode::BAD_REQUEST)?
            .with_timezone(&Utc);
        let id = Uuid::parse_str(parts[1]).map_err(|_| StatusCode::BAD_REQUEST)?;
        (Some(dt), Some(id))
    } else {
        (None, None)
    };

    // Query with Cursor Pagination
    // WHERE (created_at, id) < ($1, $2)
    // This uses the composite index efficiently
    let posts = if let (Some(ts), Some(id)) = (last_created_at, last_id) {
        sqlx::query_as!(
            Post,
            r#"SELECT p.id, p.user_id, p.content, p.created_at, u.username
               FROM posts p
               JOIN users u ON p.user_id = u.id
               WHERE (p.created_at, p.id) < ($1, $2)
               ORDER BY p.created_at DESC, p.id DESC
               LIMIT $3"#,
            ts, id, limit as i64
        )
        .fetch_all(&state.pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    } else {
        sqlx::query_as!(
            Post,
            r#"SELECT p.id, p.user_id, p.content, p.created_at, u.username
               FROM posts p
               JOIN users u ON p.user_id = u.id
               ORDER BY p.created_at DESC, p.id DESC
               LIMIT $1"#,
            limit as i64
        )
        .fetch_all(&state.pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    };

    // Generate next cursor
    let next_cursor = if posts.len() == limit as usize {
        let last_post = posts.last().unwrap();
        let cursor_str = format!("{},{}", last_post.created_at.to_rfc3339(), last_post.id);
        Some(general_purpose::STANDARD.encode(cursor_str))
    } else {
        None
    };

    Ok(Json(FeedResponse {
        items: posts,
        next_cursor,
    }))
}
