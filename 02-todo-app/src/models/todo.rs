//! Todo model and DTOs - demonstrating state management patterns

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::Type;
use uuid::Uuid;
use validator::Validate;

/// Todo status enum
/// 
/// Maps to PostgreSQL ENUM type (todo_status).
/// Demonstrates type-safe state management.
/// 
/// State transitions:
/// - todo → in_progress → done
/// - Any status → todo (reset)
/// - in_progress → todo (downgrade)
/// 
/// sqlx::Type derive enables automatic mapping between Rust enum ↔ PostgreSQL enum
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[sqlx(type_name = "todo_status", rename_all = "snake_case")]
pub enum TodoStatus {
    /// Not started
    Todo,
    /// Currently being worked on
    InProgress,
    /// Completed
    Done,
}

impl TodoStatus {
    /// Check if transition is valid
    /// 
    /// Business rules:
    /// - Can always go to any status (flexible workflow)
    /// - For stricter workflow, uncomment validation below
    pub fn can_transition_to(&self, new_status: TodoStatus) -> bool {
        // Permissive: Allow any transition
        true
        
        // Strict workflow (uncomment to enforce):
        // match (self, new_status) {
        //     // Can always stay same
        //     (a, b) if a == &b => true,
        //     // Forward flow
        //     (TodoStatus::Todo, TodoStatus::InProgress) => true,
        //     (TodoStatus::InProgress, TodoStatus::Done) => true,
        //     // Reset to todo
        //     (_, TodoStatus::Todo) => true,
        //     // Everything else forbidden
        //     _ => false,
        // }
    }
    
    /// Get all valid next statuses from current status
    pub fn valid_transitions(&self) -> Vec<TodoStatus> {
        vec![TodoStatus::Todo, TodoStatus::InProgress, TodoStatus::Done]
    }
}

impl std::fmt::Display for TodoStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            TodoStatus::Todo => write!(f, "todo"),
            TodoStatus::InProgress => write!(f, "in_progress"),
            TodoStatus::Done => write!(f, "done"),
        }
    }
}

/// Todo domain entity
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Todo {
    pub id: Uuid,
    pub title: String,
    pub description: Option<String>,
    pub status: TodoStatus,
    pub priority: i32,  // 0-3: 0=none, 1=low, 2=medium, 3=urgent
    pub due_date: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub deleted_at: Option<DateTime<Utc>>,  // Soft delete
}

/// DTO for creating new todo
#[derive(Debug, Deserialize, Validate)]
pub struct CreateTodoDto {
    #[validate(length(min = 1, max = 200, message = "Title must be 1-200 characters"))]
    pub title: String,
    
    #[validate(length(max = 5000, message = "Description max 5000 characters"))]
    pub description: Option<String>,
    
    #[validate(range(min = 0, max = 3, message = "Priority must be 0-3"))]
    pub priority: Option<i32>,
    
    pub due_date: Option<DateTime<Utc>>,
}

/// DTO for updating todo
#[derive(Debug, Deserialize, Validate)]
pub struct UpdateTodoDto {
    #[validate(length(min = 1, max = 200))]
    pub title: Option<String>,
    
    #[validate(length(max = 5000))]
    pub description: Option<String>,
    
    pub status: Option<TodoStatus>,
    
    #[validate(range(min = 0, max = 3))]
    pub priority: Option<i32>,
    
    pub due_date: Option<DateTime<Utc>>,
}

/// DTO for API responses
#[derive(Debug, Serialize)]
pub struct TodoResponse {
    pub id: Uuid,
    pub title: String,
    pub description: Option<String>,
    pub status: TodoStatus,
    pub priority: i32,
    pub due_date: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
}

impl From<Todo> for TodoResponse {
    fn from(todo: Todo) -> Self {
        Self {
            id: todo.id,
            title: todo.title,
            description: todo.description,
            status: todo.status,
            priority: todo.priority,
            due_date: todo.due_date,
            created_at: todo.created_at,
            completed_at: todo.completed_at,
        }
    }
}

/// Filter criteria for listing todos
/// 
/// Demonstrates query building with optional filters
#[derive(Debug, Deserialize)]
pub struct TodoFilter {
    /// Filter by status
    pub status: Option<TodoStatus>,
    
    /// Filter by minimum priority
    pub min_priority: Option<i32>,
    
    /// Show deleted todos
    pub include_deleted: Option<bool>,
    
    /// Limit results
    pub limit: Option<i64>,
    
    /// Offset for pagination (not recommended - use cursor instead)
    pub offset: Option<i64>,
    
    /// Sort order: created_at, due_date, priority
    pub sort_by: Option<String>,
    
    /// Sort direction: asc, desc
    pub sort_order: Option<String>,
}

impl Default for TodoFilter {
    fn default() -> Self {
        Self {
            status: None,
            min_priority: None,
            include_deleted: Some(false),  // Default: hide deleted
            limit: Some(100),  // Default limit
            offset: None,
            sort_by: Some("created_at".to_string()),
            sort_order: Some("desc".to_string()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_status_transitions() {
        assert!(TodoStatus::Todo.can_transition_to(TodoStatus::InProgress));
        assert!(TodoStatus::InProgress.can_transition_to(TodoStatus::Done));
        assert!(TodoStatus::Done.can_transition_to(TodoStatus::Todo));
    }
    
    #[test]
    fn test_status_display() {
        assert_eq!(TodoStatus::Todo.to_string(), "todo");
        assert_eq!(TodoStatus::InProgress.to_string(), "in_progress");
        assert_eq!(TodoStatus::Done.to_string(), "done");
    }
}
