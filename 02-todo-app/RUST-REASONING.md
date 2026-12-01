# Rust Reasoning: Todo App (Advanced Patterns)

## 1. Type System & Enums

### 1.1. `sqlx::Type` Derivation
We bridge the gap between Rust Enums and Postgres Enums using the `sqlx::Type` trait.

```rust
#[derive(sqlx::Type)]
#[sqlx(type_name = "todo_status", rename_all = "snake_case")]
pub enum TodoStatus {
    Todo,
    InProgress,
    Done,
}
```

*   **How it works:** `sqlx` generates code to serialize the enum variant to a string ("todo", "in_progress") that matches the Postgres label.
*   **Safety:** If Postgres returns a label not in the Rust enum, deserialization fails. This ensures strict contract adherence.

### 1.2. Option Handling (`Option<Option<T>>`)
In `UpdateTodoDto`, we see a peculiar pattern: `description: Option<Option<String>>`.

*   `None` (Outer) -> Field is missing from JSON -> **Do not update**.
*   `Some(None)` -> Field is present but null -> **Set to NULL**.
*   `Some(Some("text"))` -> Field is present with value -> **Update value**.

This distinguishes between "ignore this field" and "erase this field".

---

## 2. Dynamic Query Construction

### 2.1. The Builder Pattern (Manual)
Rust's strict type system makes dynamic SQL strings tricky. We can't just concatenate strings easily due to ownership.

```rust
let mut query = String::from("SELECT * FROM todos WHERE 1=1");
// ... append ...
```

*   **Ownership:** `query` owns the heap-allocated string. `push_str` borrows it mutably.
*   **Efficiency:** `String` is a `Vec<u8>`. Appending is amortized O(1).
*   **Safety:** We DO NOT interpolate values into the string. We interpolate *placeholders* (`$1`, `$2`) and bind values separately.

### 2.2. `sqlx::query_as` vs `query!`
*   **Project 01:** Used `query!` macros (compile-time checked).
*   **Project 02:** Uses `query_as` function (runtime checked) for dynamic queries.
    *   **Reason:** Macros need the SQL string literal at compile time. They cannot handle dynamic strings built at runtime.
    *   **Trade-off:** We lose compile-time SQL verification for the dynamic search query.

---

## 3. Error Handling & Traits

### 3.1. `From` Trait for DTOs
We implement `From<Todo>` for `TodoResponse`.

```rust
impl From<Todo> for TodoResponse {
    fn from(todo: Todo) -> Self { ... }
}
```

*   **Why:** Decouples the internal database model (`Todo`) from the public API contract (`TodoResponse`).
*   **Usage:** `todos.into_iter().map(TodoResponse::from).collect()`
*   **Power:** Allows us to change the DB schema without breaking the API, or hide internal fields (like `deleted_at`).

### 3.2. Custom Error Variants
We added `InvalidTransition` to `AppError`.

```rust
pub enum AppError {
    // ...
    InvalidTransition(String),
}
```

*   **Mapping:** This maps to `400 Bad Request` or `422 Unprocessable Entity`.
*   **Usage:** `return Err(AppError::InvalidTransition(...))` stops the flow immediately using the `?` operator.

---

## 4. Async/Await & Tokio

### 4.1. Connection Cloning
```rust
let pool = pool.clone();
```
*   `PgPool` is an `Arc<Inner>`. Cloning it is cheap (increments atomic counter).
*   We pass a clone to each repository/handler.
*   **Concurrency:** Each request gets its own future. Tokio schedules these futures on its thread pool.
*   **Blocking:** Database IO is the bottleneck. `await` yields control back to the runtime, allowing the CPU to handle other requests while waiting for Postgres.

### 4.2. State Management (`Arc<AppState>`)
*   Axum uses `State` extractor.
*   `AppState` is wrapped in `Arc` because it must be shared across threads.
*   **Immutability:** `AppState` is usually immutable. If we needed mutable shared state (e.g., a counter), we would need `Arc<Mutex<Counter>>`.

---

## 5. Testing Strategy (Unit vs Integration)

*   **Unit Tests:** Test `TodoStatus::can_transition_to`. Pure Rust logic. Fast.
*   **Integration Tests:** Test `TodoRepository::create`. Requires a running DB.
    *   **Setup:** `sqlx::test` creates a fresh DB for each test.
    *   **Teardown:** Automatically drops the DB.
    *   **Isolation:** Ensures tests don't interfere with each other.

---

## 6. Key Takeaways
1.  **Enums** are powerful for domain modeling.
2.  **Dynamic SQL** requires careful handling in Rust (runtime vs compile-time).
3.  **Type System** (Option<Option<T>>) can express complex update logic precisely.
4.  **Ownership** dictates how we pass data (Cloning Arc vs moving values).
