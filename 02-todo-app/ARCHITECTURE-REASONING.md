# Architecture Reasoning: Todo App (State Management)

## 1. Architectural Overview

This project builds upon the **Layered Architecture** established in Project 01 but introduces significant complexity in **State Management** and **Query Construction**. While Project 01 was a pure CRUD system, Project 02 implements a **State Machine** for Todo items and a **Dynamic Filter Pattern** for retrieval.

### 1.1. The State Machine Pattern

Unlike a simple `UPDATE` where any field can change to any value, a Todo app requires strict transitions for its status. We implement this logic in the **Service Layer** and enforce it via **Type Safety** in the Domain Layer.

**Flow:**
1.  **Request:** `PUT /todos/:id` with `status: "done"`
2.  **Service Layer:**
    *   Fetch current state: `status: "todo"`
    *   Validate transition: `todo` -> `done` (Allowed?)
    *   *Side Effect:* Set `completed_at` timestamp.
3.  **Repository Layer:** Execute atomic update.

**Why this matters:**
*   **Business Logic Encapsulation:** The rules of *how* a todo moves (e.g., can't go from `done` to `in_progress` if locked) live in the Service/Model, not the Controller.
*   **Data Consistency:** We ensure that `completed_at` is always set when status becomes `done`, and cleared if it reverts.

### 1.2. The Dynamic Repository Pattern

Project 01 used static SQL queries (`SELECT * FROM users WHERE id = $1`). Project 02 requires searching with optional parameters:
*   Status (optional)
*   Priority (optional)
*   Sort order (dynamic)

**The Problem:**
Writing a separate SQL query for every combination of filters is combinatorial explosion ($2^N$).

**The Solution:**
We use **Query Builder Pattern** (runtime SQL construction).
*   **Base Query:** `SELECT * FROM todos WHERE 1=1`
*   **Appenders:** `if filter.status { query.push_str(" AND status = $1") }`
*   **Safety:** We must still use parameterized queries (`$1`, `$2`) to prevent SQL Injection, even when building strings dynamically.

---

## 2. Layer-by-Layer Analysis

### 2.1. Domain Layer (Models)
*   **Enums as First-Class Citizens:** We use `TodoStatus` enum in Rust which maps directly to PostgreSQL `ENUM`.
    *   *Benefit:* Compile-time check for valid states.
    *   *Trade-off:* Migration complexity (changing enums in Postgres is harder than Varchar).
*   **DTO Separation:**
    *   `CreateTodoDto`: Minimal fields (title, priority).
    *   `UpdateTodoDto`: All fields optional (`Option<T>`).
    *   `TodoFilter`: Query parameters.

### 2.2. Service Layer
*   **Transition Logic:** The `can_transition_to` method on `TodoStatus` encapsulates the state machine rules.
*   **Soft Delete Handling:** The service layer is responsible for interpreting "delete" as "mark as deleted".

### 2.3. Repository Layer
*   **Soft Deletes:** All `SELECT` queries must implicitly include `WHERE deleted_at IS NULL`. This is a "Cross-Cutting Concern" implemented in every repository method.
*   **Returning Clause:** We use `RETURNING *` heavily to avoid a second round-trip `SELECT` after `INSERT/UPDATE`.

---

## 3. Design Decisions & Trade-offs

### 3.1. Soft Deletes vs Hard Deletes
*   **Decision:** Use Soft Deletes (`deleted_at` timestamp).
*   **Reasoning:**
    *   **Recovery:** Users often delete by mistake.
    *   **Auditing:** We keep history of all items.
    *   **Referential Integrity:** If we had comments on todos, hard deleting a todo would break or cascade delete comments.
*   **Trade-off:**
    *   **Query Complexity:** Every query needs `AND deleted_at IS NULL`.
    *   **Index Bloat:** Deleted rows still take space. We use **Partial Indexes** to mitigate this.

### 3.2. Postgres ENUM vs Reference Table
*   **Decision:** Use Native Postgres `ENUM`.
*   **Alternative:** A separate `todo_statuses` table with foreign keys.
*   **Reasoning:**
    *   **Performance:** Enums are stored as integers (4 bytes), very fast.
    *   **Simplicity:** No need for JOINs just to get the status name.
*   **Trade-off:** Harder to add new statuses dynamically (requires `ALTER TYPE`).

### 3.3. String Concatenation for Queries
*   **Decision:** Build SQL strings in Rust.
*   **Alternative:** Use an ORM (Diesel/SeaORM) or `sqlx::QueryBuilder`.
*   **Reasoning:**
    *   **Learning:** To understand *how* query builders work under the hood.
    *   **Control:** Absolute control over the generated SQL.
*   **Risk:** High risk of SQL injection if not careful (we used `sqlx::query_as` with parameters to mitigate).

---

## 4. Future Improvements
1.  **Macro for Filters:** Write a Rust macro to generate the `WHERE` clauses automatically to reduce boilerplate.
2.  **Cursor Pagination:** Currently using `OFFSET/LIMIT`. For large todo lists, `OFFSET` is slow.
3.  **Audit Log:** A separate table to track *who* changed the status and *when*.
