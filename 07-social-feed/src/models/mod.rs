use serde::{Deserialize, Serialize};
use uuid::Uuid;
use chrono::{DateTime, Utc};

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Post {
    pub id: Uuid,
    pub user_id: Uuid,
    pub content: String,
    pub created_at: DateTime<Utc>,
    pub username: String, // Joined field
}

#[derive(Debug, Deserialize)]
pub struct FeedRequest {
    pub limit: Option<i32>,
    pub cursor: Option<String>, // Base64 encoded "created_at,id"
}

#[derive(Debug, Serialize)]
pub struct FeedResponse {
    pub items: Vec<Post>,
    pub next_cursor: Option<String>,
}
