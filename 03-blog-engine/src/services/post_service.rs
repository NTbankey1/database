use crate::models::{CreatePostDto, UpdatePostDto, Post, PostWithAuthor, PostWithComments};
use crate::repositories::PostRepository;
use crate::utils::AppError;
use std::sync::Arc;
use uuid::Uuid;

pub struct PostService {
    repository: Arc<PostRepository>,
}

impl PostService {
    pub fn new(repository: Arc<PostRepository>) -> Self {
        Self { repository }
    }
    
    pub async fn create_post(&self, user_id: Uuid, dto: CreatePostDto) -> Result<Post, AppError> {
        self.repository.create(user_id, dto.title, dto.content, dto.published.unwrap_or(false)).await
    }
    
    pub async fn get_post(&self, id: Uuid) -> Result<Post, AppError> {
        self.repository.find_by_id(id).await?.ok_or(AppError::NotFound("Post not found".into()))
    }
    
    pub async fn get_post_with_author(&self, id: Uuid) -> Result<PostWithAuthor, AppError> {
        self.repository.find_by_id_with_author(id).await?.ok_or(AppError::NotFound("Post not found".into()))
    }
    
    pub async fn get_post_with_comments(&self, id: Uuid) -> Result<PostWithComments, AppError> {
        self.repository.find_by_id_with_comments(id).await?.ok_or(AppError::NotFound("Post not found".into()))
    }
    
    pub async fn list_posts(&self) -> Result<Vec<Post>, AppError> {
        self.repository.list_all().await
    }
    
    pub async fn update_post(&self, id: Uuid, dto: UpdatePostDto) -> Result<Post, AppError> {
        self.repository.update(id, dto.title, dto.content, dto.published).await
    }
    
    pub async fn delete_post(&self, id: Uuid) -> Result<(), AppError> {
        self.repository.delete(id).await
    }
}
