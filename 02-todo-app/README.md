# 🦀 Project 02: Todo App - State Management & Filtering

**Mục tiêu học:** State management với enums, filtering queries, soft deletes

---

## 🎯 New Concepts (vs Project 01)

### State Management
- ✅ PostgreSQL ENUM types (`todo_status`)
- ✅ Rust enum mapping with `sqlx::Type`
- ✅ State transitions & validation
- ✅ Business rules enforcement

### Query Patterns
- ✅ Dynamic query building
- ✅ Optional filters (status, priority)
- ✅ Sorting & ordering
- ✅ Soft deletes with `deleted_at`

### Advanced Patterns
- ✅ Partial indexes (`WHERE deleted_at IS NULL`)
- ✅ Composite indexes (`status + created_at`)
- ✅ Completed timestamp tracking
- ✅ Priority levels (0-3)

---

## 🚀 Quick Start

```bash
cd /home/ntbankey/Documents/LEARNING-SYSTEM/05-PROJECTS/02-database/02-todo-app

# Setup
cp .env.example .env
createdb todo_app_db
sqlx migrate run

# Run
cargo run
```

---

## 📝 API Examples

### Create Todo
```bash
curl -X POST http://localhost:3000/todos \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Learn Rust enums",
    "description": "Master enum types and pattern matching",
    "priority": 2,
    "due_date": "2024-12-31T23:59:59Z"
  }'
```

### List Todos (with filters)
```bash
# All todos
curl http://localhost:3000/todos

# Filter by status
curl "http://localhost:3000/todos?status=in_progress"

# Filter by priority
curl "http://localhost:3000/todos?min_priority=2"

# Sort by due date
curl "http://localhost:3000/todos?sort_by=due_date&sort_order=asc"

# Combine filters
curl "http://localhost:3000/todos?status=todo&min_priority=1&sort_by=priority&sort_order=desc"
```

### Update Status
```bash
curl -X PUT http://localhost:3000/todos/{id} \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'
```

---

## 🔑 Key Learning Points

### 1. Enum Types in PostgreSQL
```sql
CREATE TYPE todo_status AS ENUM ('todo', 'in_progress', 'done');
```

Benefits:
- ✅ Type safety at database level
- ✅ Better performance than VARCHAR
-  ✅ Self-documenting schema

### 2. Rust Enum Mapping
```rust
#[derive(sqlx::Type)]
#[sqlx(type_name = "todo_status", rename_all = "snake_case")]
pub enum TodoStatus {
    Todo,
    InProgress,
    Done,
}
```

### 3. State Transition Validation
```rust
impl TodoStatus {
    pub fn can_transition_to(&self, new_status: TodoStatus) -> bool {
        // Business rules here
    }
}
```

### 4. Dynamic Query Building
```rust
let mut query = String::from("SELECT * FROM todos WHERE 1=1");
if let Some(status) = filter.status {
    query.push_str(&format!(" AND status = '{}'", status));
}
```

### 5. Soft Deletes
```sql
-- Soft delete
UPDATE todos SET deleted_at = NOW() WHERE id = $1;

-- Query active only
SELECT * FROM todos WHERE deleted_at IS NULL;
```

---

## 🎓 Exercises

### Exercise 1: Strict State Transitions
Modify `TodoStatus:: can_transition_to()` to enforce:
- `todo` → `in_progress` → `done` (forward only)
- Can reset to `todo` from any state

### Exercise 2: Add Tags
Add tags support:
```sql
ALTER TABLE todos ADD COLUMN tags TEXT[];
CREATE INDEX idx_todos_tags ON todos USING GIN(tags);
```

### Exercise 3: Due Date Filtering
Add query filter for:
- Overdue todos (`due_date < NOW()`)
- Upcoming (next 7 days)

### Exercise 4: Bulk Operations
Add endpoint: `PUT /todos/bulk-status` to update multiple todos

### Exercise 5: Statistics
Add endpoint: `GET /todos/stats` returning:
- Count by status
- Avg completion time
- Overdue count

---

## 📊 Database Schema

```sql
CREATE TABLE todos (
    id UUID PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status todo_status DEFAULT 'todo',
    priority INTEGER CHECK (priority >= 0 AND priority <= 3),
    due_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

-- Strategic indexes
CREATE INDEX idx_todos_status ON todos(status);
CREATE INDEX idx_todos_status_created_at ON todos(status, created_at DESC);
CREATE INDEX idx_todos_active ON todos(id) WHERE deleted_at IS NULL;
```

---

## 🆚 Comparison with Project 01

| Feature | Project 01 (User) | Project 02 (Todo) |
|---------|-------------------|-------------------|
| **Enum types** | ❌ None | ✅ TodoStatus enum |
| **Filtering** | ❌ Basic list | ✅ Multiple filters |
| **Soft delete** | ❌ Hard delete | ✅ Soft delete |
| **State machine** | ❌ No states | ✅ Status transitions |
| **Timestamps** | ✅ created/updated | ✅ + completed_at |
| **Priority** | ❌ No concept | ✅ 0-3 levels |

---

## 🔥 Advanced Topics

### Cursor-based Pagination
Replace offset with cursor:
```rust
pub struct TodoCursor {
    pub last_created_at: DateTime<Utc>,
    pub last_id: Uuid,
}

// WHERE (created_at, id) < ($1, $2)
```

### Full-text Search
```sql
ALTER TABLE todos ADD COLUMN search_vector tsvector;
CREATE INDEX idx_todos_search ON todos USING GIN(search_vector);
```

### Audit Log
Track all status changes:
```sql
CREATE TABLE todo_history (
    id UUID PRIMARY KEY,
    todo_id UUID REFERENCES todos(id),
    old_status todo_status,
    new_status todo_status,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 📚 Next Project

**Project 03: Blog Engine** - Relationships & Joins
- One-to-many (users → posts)
- Nested resources (posts → comments)
- JOIN queries
- N+1 problem solutions

---

**Happy learning! 🚀**

Location: `/home/ntbankey/Documents/LEARNING-SYSTEM/05-PROJECTS/02-database/02-todo-app`
