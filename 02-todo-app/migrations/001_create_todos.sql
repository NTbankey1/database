-- Create enum type for todo status
-- PostgreSQL supports native enum types for better type safety and performance
CREATE TYPE todo_status AS ENUM ('todo', 'in_progress', 'done');

-- Create todos table
CREATE TABLE IF NOT EXISTS todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status todo_status NOT NULL DEFAULT 'todo',
    priority INTEGER NOT NULL DEFAULT 0 CHECK (priority >= 0 AND priority <= 3),
    due_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ  -- Soft delete support
);

-- Index on status for filtering queries
-- Common query: SELECT * FROM todos WHERE status = 'todo'
CREATE INDEX idx_todos_status ON todos(status);

-- Index on created_at for sorting (newest first)
CREATE INDEX idx_todos_created_at ON todos(created_at DESC);

-- Partial index for active (non-deleted) todos
-- Optimizes: SELECT * FROM todos WHERE deleted_at IS NULL
CREATE INDEX idx_todos_active ON todos(id) WHERE deleted_at IS NULL;

-- Composite index for common query pattern: filter by status + sort by created_at
-- Optimizes: SELECT * FROM todos WHERE status = 'todo' ORDER BY created_at DESC
CREATE INDEX idx_todos_status_created_at ON todos(status, created_at DESC);

-- Index on due_date for upcoming tasks queries
CREATE INDEX idx_todos_due_date ON todos(due_date) WHERE due_date IS NOT NULL;

-- Add comments for documentation
COMMENT ON TABLE todos IS 'Todo items with state management';
COMMENT ON COLUMN todos.id IS 'Unique identifier (UUID v4)';
COMMENT ON COLUMN todos.title IS 'Todo title (max 200 chars)';
COMMENT ON COLUMN todos.description IS 'Optional detailed description';
COMMENT ON COLUMN todos.status IS 'Current status: todo, in_progress, or done';
COMMENT ON COLUMN todos.priority IS 'Priority level: 0 (none) to 3 (urgent)';
COMMENT ON COLUMN todos.due_date IS 'Optional deadline';
COMMENT ON COLUMN todos.created_at IS 'Timestamp when todo was created';
COMMENT ON COLUMN todos.updated_at IS 'Timestamp when todo was last modified';
COMMENT ON COLUMN todos.completed_at IS 'Timestamp when todo was marked as done';
COMMENT ON COLUMN todos.deleted_at IS 'Timestamp when todo was soft-deleted (NULL = active)';
