//! Todo repository - Data access with filtering & soft deletes

use crate::models::{Todo, TodoFilter, TodoStatus};
use crate::utils::error::AppError;
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

pub struct TodoRepository {
    pool: PgPool,
}

impl TodoRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
    
    /// Create new todo
    pub async fn create(
        &self,
        title: String,
        description: Option<String>,
        priority: i32,
        due_date: Option<chrono::DateTime<Utc>>,
    ) -> Result<Todo, AppError> {
        let todo = sqlx::query_as!(
            Todo,
            r#"
            INSERT INTO todos (id, title, description, status, priority, due_date, created_at, updated_at)
            VALUES (gen_random_uuid(), $1, $2, 'todo', $3, $4, NOW(), NOW())
            RETURNING id, title, description, status as "status: TodoStatus", priority, due_date,
                      created_at, updated_at, completed_at, deleted_at
            "#,
            title,
            description,
            priority,
            due_date,
        )
        .fetch_one(&self.pool)
        .await?;
        
        Ok(todo)
    }
    
    /// Find by ID (excluding deleted)
    pub async fn find_by_id(&self, id: Uuid) -> Result<Option<Todo>, AppError> {
        let todo = sqlx::query_as!(
            Todo,
            r#"SELECT id, title, description, status as "status: TodoStatus", priority, due_date,
                      created_at, updated_at, completed_at, deleted_at
               FROM todos WHERE id = $1 AND deleted_at IS NULL"#,
            id
        )
        .fetch_optional(&self.pool)
        .await?;
        
        Ok(todo)
    }
    
    /// List todos with optional filters 
    pub async fn list(&self, filter: TodoFilter) -> Result<Vec<Todo>, AppError> {
        let mut query = String::from(
            r#"SELECT id, title, description, status, priority, due_date,
                      created_at, updated_at, completed_at, deleted_at
               FROM todos WHERE 1=1"#
        );
        
        // Build WHERE clauses
        if !filter.include_deleted.unwrap_or(false) {
            query.push_str(" AND deleted_at IS NULL");
        }
        
        if let Some(status) = filter.status {
            query.push_str(&format!(" AND status = '{}'", status));
        }
        
        if let Some(min_priority) = filter.min_priority {
            query.push_str(&format!(" AND priority >= {}", min_priority));
        }
        
        // Add ORDER BY
        let sort_by = filter.sort_by.as_deref().unwrap_or("created_at");
        let sort_order = filter.sort_order.as_deref().unwrap_or("desc");
        query.push_str(&format!(" ORDER BY {} {}", sort_by, sort_order.to_uppercase()));
        
        // Add LIMIT and OFFSET
        let limit = filter.limit.unwrap_or(100);
        query.push_str(&format!(" LIMIT {}", limit));
        
        if let Some(offset) = filter.offset {
            query.push_str(&format!(" OFFSET {}", offset));
        }
        
        let todos = sqlx::query_as::<_, Todo>(&query)
            .fetch_all(&self.pool)
            .await?;
        
        Ok(todos)
    }
    
    /// Update todo
    pub async fn update(
        &self,
        id: Uuid,
        title: Option<String>,
        description: Option<Option<String>>,
        status: Option<TodoStatus>,
        priority: Option<i32>,
        due_date: Option<Option<chrono::DateTime<Utc>>>,
    ) -> Result<Todo, AppError> {
        // Get current todo
        let current = self.find_by_id(id).await?
            .ok_or_else(|| AppError::NotFound("Todo not found".to_string()))?;
        
        // Apply updates
        let new_title = title.unwrap_or(current.title);
        let new_description = description.unwrap_or(current.description);
        let new_status = status.unwrap_or(current.status);
        let new_priority = priority.unwrap_or(current.priority);
        let new_due_date = due_date.unwrap_or(current.due_date);
        
        // Set completed_at if transitioning to done
        let completed_at = if new_status == TodoStatus::Done && current.status != TodoStatus::Done {
            Some(Utc::now())
        } else if new_status != TodoStatus::Done {
            None
        } else {
            current.completed_at
        };
        
        let todo = sqlx::query_as!(
            Todo,
            r#"UPDATE todos
               SET title = $1, description = $2, status = $3, priority = $4, 
                   due_date = $5, updated_at = NOW(), completed_at = $6
               WHERE id = $7
               RETURNING id, title, description, status as "status: TodoStatus", priority, due_date,
                         created_at, updated_at, completed_at, deleted_at"#,
            new_title,
            new_description,
            new_status as TodoStatus,
            new_priority,
            new_due_date,
            completed_at,
            id,
        )
        .fetch_one(&self.pool)
        .await?;
        
        Ok(todo)
    }
    
    /// Soft delete todo
    pub async fn delete(&self, id: Uuid) -> Result<(), AppError> {
        let result = sqlx::query!(
            "UPDATE todos SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL",
            id
        )
        .execute(&self.pool)
        .await?;
        
        if result.rows_affected() == 0 {
            return Err(AppError::NotFound("Todo not found".to_string()));
        }
        
        Ok(())
    }
}
