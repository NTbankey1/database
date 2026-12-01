# Database Reasoning: Todo App (PostgreSQL)

## 1. Schema Design

The `todos` table is designed to support a high-write, high-read workload with specific requirements for filtering and state management.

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
```

### 1.1. Data Types
*   **UUID:** Used for ID to prevent enumeration attacks and allow client-side generation.
*   **VARCHAR(200):** Title length limit prevents abuse while allowing expressive tasks.
*   **TEXT:** Description can be long. Postgres `TEXT` and `VARCHAR` have similar performance characteristics (TOAST storage).
*   **TIMESTAMPTZ:** Always use timezone-aware timestamps to avoid UTC confusion.

### 1.2. The `todo_status` ENUM
```sql
CREATE TYPE todo_status AS ENUM ('todo', 'in_progress', 'done');
```
*   **Internals:** Postgres stores enums as 4-byte integers (OIDs) mapped to system catalogs (`pg_enum`).
*   **Storage:** Extremely efficient compared to `VARCHAR` ("in_progress" = 11 bytes vs 4 bytes).
*   **Sorting:** Enums sort by their declaration order (`todo` < `in_progress` < `done`).

---

## 2. Indexing Strategy

Indexing is critical for the "Filtering" requirement of this project.

### 2.1. Partial Indexes (Soft Delete Optimization)
```sql
CREATE INDEX idx_todos_active ON todos(id) WHERE deleted_at IS NULL;
```
*   **Why:** 99% of queries will filter out deleted items.
*   **Benefit:** The index *only* contains active rows. It is smaller, faster to scan, and faster to update when deleted rows pile up.

### 2.2. Composite Indexes (Sorting & Filtering)
```sql
CREATE INDEX idx_todos_status_created_at ON todos(status, created_at DESC);
```
*   **Scenario:** "Show me all 'in_progress' tasks, newest first."
*   **Explanation:**
    1.  Postgres jumps to the `status='in_progress'` section of the B-Tree.
    2.  It then reads sequentially because the second column `created_at` is already sorted.
*   **Without this:** Postgres would do an Index Scan on `status`, then a Memory Sort on `created_at`.

### 2.3. Priority Index
```sql
CREATE INDEX idx_todos_priority ON todos(priority DESC);
```
*   **Scenario:** "Show me high priority tasks."
*   **Cardinality:** Low (only 0, 1, 2, 3).
*   **Effectiveness:** B-Tree indexes on low-cardinality columns are often skipped by the planner in favor of Seq Scan unless the distribution is highly skewed (e.g., only 1% are high priority).

---

## 3. Advanced Query Patterns

### 3.1. Dynamic WHERE Clauses
The challenge is ensuring the Query Planner can still use indexes when `WHERE` clauses change.
*   `WHERE status = $1` -> Uses `idx_todos_status`
*   `WHERE priority > $1` -> Uses `idx_todos_priority`
*   `WHERE status = $1 AND priority > $2` -> Postgres can use **Bitmap Index Scan** to combine both indexes.

### 3.2. Soft Delete Implementation
*   **Delete:** `UPDATE todos SET deleted_at = NOW() WHERE id = $1`
    *   This is an `UPDATE` operation, which creates a new row version (MVCC).
    *   Vacuuming is essential to clean up the "dead" version.
*   **Restore:** `UPDATE todos SET deleted_at = NULL WHERE id = $1`

### 3.3. Concurrency Control
*   **Scenario:** Two users update the same todo at the same time.
*   **Mechanism:** Postgres uses **Row-Level Locking** on `UPDATE`.
*   **Behavior:** The second transaction waits for the first to commit/rollback.
*   **Project 02:** We rely on implicit locking. (Project 06 will explore explicit `FOR UPDATE`).

---

## 4. Performance Considerations

### 4.1. TOAST (The Oversized-Attribute Storage Technique)
*   The `description` field is `TEXT`.
*   If a description exceeds ~2KB, Postgres compresses it and moves it to a separate TOAST table.
*   **Impact:** `SELECT *` fetches TOAST data. If we only list titles, we should do `SELECT id, title` to avoid fetching heavy descriptions.

### 4.2. NULL Handling in Indexes
*   `due_date` is nullable.
*   B-Tree indexes *do* store NULLs (unlike Oracle).
*   `ORDER BY due_date` puts NULLs last by default.
*   `ORDER BY due_date NULLS FIRST` can be expensive if not indexed specifically.

---

## 5. Checklist for Production
1.  [ ] **Vacuuming:** Ensure Autovacuum is tuned for the high rate of updates (soft deletes).
2.  [ ] **Connection Pool:** Use `pgbouncer` in front of the app for high concurrency.
3.  [ ] **Backup:** `pg_dump` must include the ENUM type definition.
