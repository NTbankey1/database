//! Post repository - Demonstrates JOIN queries and N+1 problem solutions
use crate::models::{Post, PostWithAuthor, AuthorInfo, post::PostWithComments, comment::CommentWithAuthor};
use crate::utils::AppError;
use sqlx::PgPool;
use uuid::Uuid;
use std::collections::HashMap;

pub struct PostRepository {
    pool: PgPool,
}

impl PostRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
    
    pub async fn create(&self, user_id: Uuid, title: String, content: String, published: bool) -> Result<Post, AppError> {
        let post = sqlx::query_as!(
            Post,
            "INSERT INTO posts (user_id, title, content, published, created_at, updated_at)
             VALUES ($1, $2, $3, $4, NOW(), NOW()) RETURNING *",
            user_id, title, content, published
        ).fetch_one(&self.pool).await?;
        Ok(post)
    }
    
    pub async fn find_by_id(&self, id: Uuid) -> Result<Option<Post>, AppError> {
        Ok(sqlx::query_as!(Post, "SELECT * FROM posts WHERE id = $1", id)
            .fetch_optional(&self.pool).await?)
    }
    
    // JOIN query - get post with author in 1 query
    pub async fn find_by_id_with_author(&self, id: Uuid) -> Result<Option<PostWithAuthor>, AppError> {
        let row = sqlx::query!(
            r#"SELECT p.id, p.title, p.content, p.published, p.created_at,
                      u.id as author_id, u.username
               FROM posts p
               JOIN users u ON p.user_id = u.id
               WHERE p.id = $1"#,
            id
        ).fetch_optional(&self.pool).await?;
        
        Ok(row.map(|r| PostWithAuthor {
            id: r.id,
            title: r.title,
            content: r.content,
            published: r.published,
            created_at: r.created_at,
            author: AuthorInfo { id: r.author_id, username: r.username },
        }))
    }
    
    // Solution to N+1: Get post with all comments in 2 queries
    pub async fn find_by_id_with_comments(&self, id: Uuid) -> Result<Option<PostWithComments>, AppError> {
        // Query 1: Get post with author
        let post = self.find_by_id_with_author(id).await?.ok_or(AppError::NotFound("Post not found".into()))?;
        
        // Query 2: Get all comments for this post
        let comments = sqlx::query!(
            r#"SELECT c.id, c.content, c.created_at, u.id as author_id, u.username
               FROM comments c
               JOIN users u ON c.user_id = u.id
               WHERE c.post_id = $1
               ORDER BY c.created_at"#,
            id
        ).fetch_all(&self.pool).await?;
        
        Ok(Some(PostWithComments {
            id: post.id,
            title: post.title,
            content: post.content,
            author: post.author,
            comments: comments.into_iter().map(|c| CommentWithAuthor {
                id: c.id,
                content: c.content,
                created_at: c.created_at,
                author: crate::models::comment::AuthorInfo { id: c.author_id, username: c.username },
            }).collect(),
            created_at: post.created_at,
        }))
    }
    
    pub async fn list_all(&self) -> Result<Vec<Post>, AppError> {
        Ok(sqlx::query_as!(Post, "SELECT * FROM posts ORDER BY created_at DESC")
            .fetch_all(&self.pool).await?)
    }
    
    pub async fn update(&self, id: Uuid, title: Option<String>, content: Option<String>, published: Option<bool>) -> Result<Post, AppError> {
        let current = self.find_by_id(id).await?.ok_or(AppError::NotFound("Post not found".into()))?;
        let post = sqlx::query_as!(
            Post,
            "UPDATE posts SET title = $1, content = $2, published = $3, updated_at = NOW()
             WHERE id = $4 RETURNING *",
            title.unwrap_or(current.title),
            content.unwrap_or(current.content),
            published.unwrap_or(current.published),
            id
        ).fetch_one(&self.pool).await?;
        Ok(post)
    }
    
    pub async fn delete(&self, id: Uuid) -> Result<(), AppError> {
        sqlx::query!("DELETE FROM posts WHERE id = $1", id).execute(&self.pool).await?;
        Ok(())
    }
}
