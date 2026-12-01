//! Todo service - Business logic for state management

use crate::models::{CreateTodoDto, Todo, TodoFilter, UpdateTodoDto};
use crate::repositories::TodoRepository;
use crate::utils::error::AppError;
use std::sync::Arc;
use uuid::Uuid;

pub struct TodoService {
    repository: Arc<TodoRepository>,
}

impl TodoService {
    pub fn new(repository: Arc<TodoRepository>) -> Self {
        Self { repository }
    }
    
    pub async fn create_todo(&self, dto: CreateTodoDto) -> Result<Todo, AppError> {
        let priority = dto.priority.unwrap_or(0);
        let todo = self.repository.create(
            dto.title,
            dto.description,
            priority,
            dto.due_date,
        ).await?;
        
        tracing::info!("Todo created: {}", todo.id);
        Ok(todo)
    }
    
    pub async fn get_todo(&self, id: Uuid) -> Result<Todo, AppError> {
        self.repository.find_by_id(id).await?
            .ok_or_else(|| AppError::NotFound("Todo not found".to_string()))
    }
    
    pub async fn list_todos(&self, filter: TodoFilter) -> Result<Vec<Todo>, AppError> {
        self.repository.list(filter).await
    }
    
    pub async fn update_todo(&self, id: Uuid, dto: UpdateTodoDto) -> Result<Todo, AppError> {
        // Validate state transition if status is being changed
        if let Some(new_status) = dto.status {
            let current = self.get_todo(id).await?;
            if !current.status.can_transition_to(new_status) {
                return Err(AppError::InvalidTransition(
                    format!("Cannot transition from {} to {}", current.status, new_status)
                ));
            }
        }
        
        self.repository.update(
            id,
            dto.title,
            dto.description.map(Some),
            dto.status,
            dto.priority,
            dto.due_date.map(Some),
        ).await
    }
    
    pub async fn delete_todo(&self, id: Uuid) -> Result<(), AppError> {
        self.repository.delete(id).await
    }
}
