# 🦀 Rust Reasoning - CRUD User Project

> **Dự án:** 01-crud-user  
> **Mục tiêu:** Hiểu sâu về Rust concepts trong context của backend database programming

---

## 📚 Table of Contents

1. [Ownership & Borrowing trong Database Context](#1-ownership--borrowing-trong-database-context)
2. [Arc<T> và Shared State](#2-arct-và-shared-state)
3. [Async/Await Internals](#3-asyncawait-internals)
4. [Result<T, E> và Error Handling](#4-resultt-e-và-error-handling)
5. [Traits & Generics](#5-traits--generics)
6. [Lifetimes](#6-lifetimes)
7. [Type System & Safety](#7-type-system--safety)
8. [Memory Layout & Performance](#8-memory-layout--performance)
9. [Pattern Matching](#9-pattern-matching)
10. [Macros](#10-macros)

---

## 1. Ownership & Borrowing trong Database Context

### 1.1. Ownership Basics

**3 rules của ownership:**
1. Mỗi value có duy nhất một owner
2. Chỉ có thể có một owner tại một thời điểm
3. Khi owner out of scope, value bị drop

**Example:**
```rust
fn main() {
    let s1 = String::from("hello");  // s1 owns the String
    let s2 = s1;                     // Ownership moved to s2
    // println!("{}", s1);            // ❌ ERROR: s1 no longer valid
    println!("{}", s2);               // ✅ OK: s2 is owner
}  // s2 dropped, memory freed
```

### 1.2. Connection Pool & Ownership

**Problem: Sharing database pool**

```rust
// ❌ This doesn't work
fn main() {
    let pool = create_pool().await;
    
    let repo1 = UserRepository::new(pool);  // pool moved to repo1
    let repo2 = ProductRepository::new(pool);  // ❌ ERROR: pool already moved!
}
```

**Solution: Arc<T> (Atomic Reference Counted)**

```rust
use std::sync::Arc;

// ✅ Multiple owners via Arc
#[tokio::main]
async fn main() {
    let pool = Arc::new(create_pool().await);  // ← Arc wrapper
    
    let repo1 = UserRepository::new(pool.clone());      // Arc clone (cheap)
    let repo2 = ProductRepository::new(pool.clone());   // Arc clone
    
    // pool, repo1, repo2 all share same PgPool instance
}
```

**How Arc works:**

```rust
struct Arc<T> {
    ptr: *const ArcInner<T>,  // Pointer to heap data
}

struct ArcInner<T> {
    strong_count: AtomicUsize,  // Reference counter
    data: T,
}

// Clone
let arc1 = Arc::new(data);     // strong_count = 1
let arc2 = arc1.clone();       // strong_count = 2 (increment)
let arc3 = arc1.clone();       // strong_count = 3

// Drop
drop(arc1);  // strong_count = 2 (decrement)
drop(arc2);  // strong_count = 1
drop(arc3);  // strong_count = 0 → deallocate data
```

**Memory layout:**

```
Stack                      Heap
┌──────────┐              ┌───────────────────┐
│ arc1 (8) │─────────────>│ strong_count: 3   │
└──────────┘              │ data: PgPool {...}│
                          └───────────────────┘
┌──────────┐                      ▲
│ arc2 (8) │──────────────────────┘
└──────────┘
┌──────────┐
│ arc3 (8) │──────────────────────┘
└──────────┘
```

**Cost analysis:**
- `Arc::clone()`: ~5ns (increment atomic counter)
- Moving ownership: 0ns (just change owner)
- Clone actual PgPool: EXPENSIVE (create new connection pool!)

### 1.3. Borrowing trong Function Calls

```rust
// ❌ Taking ownership
fn create_user(pool: PgPool, email: String) -> Result<User> {
    // pool moved here, caller can't use it anymore
}

let pool = create_pool().await;
create_user(pool, "email@example.com".into());  // pool moved
create_user(pool, "email2@example.com".into());  // ❌ ERROR: pool moved above!
```

```rust
// ✅ Borrowing (immutable reference)
fn create_user(pool: &PgPool, email: &str) -> Result<User> {
    // Borrow pool and email, don't take ownership
}

let pool = create_pool().await;
create_user(&pool, "email@example.com");   // Borrow
create_user(&pool, "email2@example.com");  // ✅ OK: pool still valid
```

**Borrow checker rules:**
- ✅ Many immutable references: `&T`
- ✅ One mutable reference: `&mut T`
- ❌ Mix mutable + immutable

```rust
let mut x = 5;
let r1 = &x;      // ✅ OK: immutable borrow
let r2 = &x;      // ✅ OK: multiple immutable borrows
let r3 = &mut x;  // ❌ ERROR: can't have mutable while immutable exists

// After r1, r2 no longer used:
drop(r1);
drop(r2);
let r3 = &mut x;  // ✅ OK: now can have mutable borrow
```

### 1.4. Ownership trong Repository Pattern

```rust
pub struct UserRepository {
    pool: PgPool,  // ← Owns the pool (bad - can't share)
}

impl UserRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }  // pool moved into struct
    }
}

let pool = create_pool().await;
let repo1 = UserRepository::new(pool);  // pool moved
let repo2 = UserRepository::new(pool);  // ❌ ERROR: pool already moved
```

**Fix: Use Arc<PgPool>**

```rust
pub struct UserRepository {
    pool: Arc<PgPool>,  // ← Share ownership via Arc
}

impl UserRepository {
    pub fn new(pool: Arc<PgPool>) -> Self {
        Self { pool }
    }
    
    pub async fn find_by_id(&self, id: Uuid) -> Result<Option<User>> {
        // self.pool is &Arc<PgPool>
        // Arc<PgPool> implements Deref -> &PgPool
        // So we can use &self.pool as &PgPool
        sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
            .fetch_optional(&*self.pool)  // ← Deref Arc to PgPool
            .await
            .map_err(Into::into)
    }
}

// Usage
let pool = Arc::new(create_pool().await);
let repo1 = UserRepository::new(pool.clone());  // Share
let repo2 = UserRepository::new(pool.clone());  // Share
```

---

## 2. Arc<T> và Shared State

### 2.1. Vì Sao Cần Arc?

**Scenario: Axum handlers**

```rust
// Axum handler
async fn get_user(
    State(service): State<Arc<UserService>>,  // ← Extracted from shared state
    Path(id): Path<Uuid>,
) -> Result<Json<User>, AppError> {
    let user = service.get_user(id).await?;
    Ok(Json(user))
}

// Problem: Handler được gọi concurrently (parallel requests)
// Request 1: get_user(id=1) ─┐
// Request 2: get_user(id=2)  ├─> Cùng lúc cùng access service
// Request 3: get_user(id=3) ─┘

// Nếu không có Arc:
// - Service phải clone cho mỗi request (EXPENSIVE)
// - Hoặc lock (SLOW)

// Với Arc:
// - Tất cả requests share same service instance
// - Clone Arc = cheap (increment counter)
// - No locks needed (immutable sharing)
```

### 2.2. Arc vs Rc

| Feature | `Arc<T>` | `Rc<T>` |
|---------|----------|---------|
| **Thread-safe** | ✅ Yes (Atomic) | ❌ No |
| **Use in async** | ✅ Yes | ❌ No |
| **Performance** | Slightly slower | Faster |
| **Use case** | Multi-threaded, async | Single-threaded |

```rust
use std::rc::Rc;
use std::sync::Arc;

// ❌ Rc doesn't implement Send
async fn bad_handler(service: Rc<UserService>) {
    // ERROR: Rc<UserService> cannot be sent between threads safely
}

// ✅ Arc implements Send + Sync
async fn good_handler(service: Arc<UserService>) {
    // OK: Arc can be shared across async tasks (threads)
}
```

### 2.3. Arc + Mutex (Mutable Shared State)

**Arc alone = immutable sharing**

```rust
let counter = Arc::new(0);
let counter_clone = counter.clone();

// ❌ Can't mutate
*counter += 1;  // ERROR: cannot mutate through Arc
```

**Arc + Mutex = mutable sharing**

```rust
use std::sync::Mutex;

let counter = Arc::new(Mutex::new(0));

// Thread 1
let counter1 = counter.clone();
tokio::spawn(async move {
    let mut num = counter1.lock().unwrap();  // Acquire lock
    *num += 1;
});  // Lock released when `num` drops

// Thread 2
let counter2 = counter.clone();
tokio::spawn(async move {
    let mut num = counter2.lock().unwrap();
    *num += 1;
});
```

**When to use Arc + Mutex:**
- ✅ Shared mutable state (counters, caches)
- ❌ Database connections (use Arc alone - sqlx::Pool handles mutability internally)

---

## 3. Async/Await Internals

### 3.1. Async Functions = State Machines

**Synchronous function:**
```rust
fn get_user_sync(id: Uuid) -> User {
    let conn = connect_db();     // Wait (blocking)
    let user = query_user(conn);  // Wait (blocking)
    user
}

// Timeline:
// [connect_db ████████████] [query_user ██████] [return]
// Thread blocked entire time
```

**Async function:**
```rust
async fn get_user_async(id: Uuid) -> User {
    let conn = connect_db().await;   // Yield if not ready
    let user = query_user(conn).await; // Yield if not ready
    user
}

// Timeline:
// [connect_db started] -> yield -> [do other work] -> [connect_db ready] -> [query started] -> ...
// Thread can do other work while waiting
```

**Under the hood: State machine**

```rust
// This async fn:
async fn get_user(id: Uuid) -> User {
    let conn = connect_db().await;   // await point 1
    let user = query_user(conn).await; // await point 2
    user
}

// Compiles to:
enum GetUserFuture {
    Start { id: Uuid },
    ConnectingDb { future: ConnectFuture },
    QueryingUser { conn: Connection, future: QueryFuture },
    Done,
}

impl Future for GetUserFuture {
    type Output = User;
    
    fn poll(self: Pin<&mut Self>, cx: &mut Context) -> Poll<User> {
        match self.state {
            Start { id } => {
                // Start connecting
                let future = connect_db();
                self.state = ConnectingDb { future };
                Poll::Pending  // Not ready yet
            }
            ConnectingDb { future } => {
                match future.poll(cx) {
                    Poll::Ready(conn) => {
                        // Connection ready, start query
                        let future = query_user(conn);
                        self.state = QueryingUser { conn, future };
                        Poll::Pending
                    }
                    Poll::Pending => Poll::Pending  // Still connecting
                }
            }
            QueryingUser { future } => {
                match future.poll(cx) {
                    Poll::Ready(user) => {
                        self.state = Done;
                        Poll::Ready(user)  // Finished!
                    }
                    Poll::Pending => Poll::Pending
                }
            }
            Done => panic!("polled after completion"),
        }
    }
}
```

### 3.2. Tokio Runtime

**Single-threaded runtime:**
```rust
#[tokio::main(flavor = "current_thread")]
async fn main() {
    // All tasks run on 1 thread (event loop)
}
```

**Multi-threaded runtime (default):**
```rust
#[tokio::main]  // Default: multi-threaded
async fn main() {
    // Tasks run on thread pool (num_cpus threads)
}
```

**How tokio schedules tasks:**

```
Task Queue: [Task1, Task2, Task3, ...]

Thread Pool:
  Thread 1: Poll Task1 -> Pending -> yield -> Poll Task2 -> Ready -> complete
  Thread 2: Poll Task3 -> Pending -> yield -> Poll Task4 -> ...
  Thread 3: Poll Task5 -> ...
  
When task yields (await on I/O):
  1. Task returns Poll::Pending
  2. Tokio puts task aside
  3. Tokio polls next task
  4. When I/O ready, wake task
  5. Tokio polls task again
```

### 3.3. Send + Sync Bounds

**Send:** Can transfer ownership across threads
**Sync:** Can share references across threads (`&T` is `Send`)

```rust
// ✅ Arc<PgPool> implements Send + Sync
async fn handler(pool: Arc<PgPool>) {
    tokio::spawn(async move {
        // OK: Arc<PgPool> can move to new task (Send)
    });
}

// ❌ Rc<PgPool> doesn't implement Send
async fn bad_handler(pool: Rc<PgPool>) {
    tokio::spawn(async move {
        // ERROR: Rc<PgPool> can't cross thread boundary
    });
}
```

**Why pools need Send + Sync:**
```rust
// Axum creates new task for each request
// Each task may run on different thread
// Pool must be Send (move to task) + Sync (shared via Arc)

async fn handle_request(State(pool): State<Arc<PgPool>>) {
    // This handler may run on any thread in tokio pool
    // pool must be Send + Sync
}
```

---

## 4. Result<T, E> และ Error Handling

### 4.1. Result Type

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}

// Example
let result: Result<User, AppError> = service.get_user(id).await;

match result {
    Ok(user) => println!("Found: {}", user.email),
    Err(e) => println!("Error: {}", e),
}
```

### 4.2. ? Operator (Error Propagation)

**Without ?:**
```rust
fn get_user(id: Uuid) -> Result<User, AppError> {
    let user = match repository.find_by_id(id) {
        Ok(Some(user)) => user,
        Ok(None) => return Err(AppError::NotFound),
        Err(e) => return Err(e),
    };
    
    Ok(user)
}
```

**With ?:**
```rust
fn get_user(id: Uuid) -> Result<User, AppError> {
    let user = repository.find_by_id(id)?  // ← Auto propagate error
        .ok_or(AppError::NotFound)?;        // ← Convert Option -> Result
    
    Ok(user)
}
```

**How ? works:**

```rust
// This:
let user = repository.find_by_id(id)?;

// Expands to:
let user = match repository.find_by_id(id) {
    Ok(val) => val,
    Err(e) => return Err(e.into()),  // ← Auto convert via From trait
};
```

### 4.3. Error Conversion (thiserror)

```rust
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),  // ← Auto implements From<sqlx::Error>
    
    #[error("Not found: {0}")]
    NotFound(String),
}

// Generated code:
impl From<sqlx::Error> for AppError {
    fn from(e: sqlx::Error) -> Self {
        AppError::DatabaseError(e)
    }
}

// Usage:
fn get_user(id: Uuid) -> Result<User, AppError> {
    let user = sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
        .fetch_one(&pool)
        .await?;  // ← sqlx::Error auto converts to AppError::DatabaseError
    
    Ok(user)
}
```

### 4.4. Error Handling Layers

```
┌─────────────────────────────────────┐
│  Routes:  AppError → HTTP Response  │  Convert to status code + JSON
├─────────────────────────────────────┤
│  Services: Business errors          │  Validation, NotFound, Conflict
├─────────────────────────────────────┤
│  Repository: Database errors        │  sqlx::Error
└─────────────────────────────────────┘
```

**Example:**

```rust
// Repository
impl UserRepository {
    pub async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, sqlx::Error> {
        sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
            .fetch_optional(&self.pool)
            .await
        // Returns sqlx::Error on database failure
    }
}

// Service
impl UserService {
    pub async fn get_user(&self, id: Uuid) -> Result<User, AppError> {
        self.repository.find_by_id(id).await?  // sqlx::Error -> AppError::DatabaseError
            .ok_or(AppError::NotFound("User not found".into()))  // None -> NotFound
    }
}

// Handler
async fn get_user_handler(id: Uuid) -> Result<Json<User>, AppError> {
    let user = service.get_user(id).await?;  // AppError propagates
    Ok(Json(user))
}  // Axum calls into_response() on AppError -> HTTP response

// AppError -> HTTP
impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AppError::NotFound(_) => (StatusCode::NOT_FOUND, self.to_string()),
            AppError::DatabaseError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "Internal error".into()),
            // ...
        };
        (status, Json(json!({ "error": message }))).into_response()
    }
}
```

---

## 5. Traits & Generics

### 5.1. Traits (Interfaces)

**Problem: Multiple implementations**

```rust
// Want to support multiple databases
pub struct PostgresUserRepository { /* ... */ }
pub struct MongoUserRepository { /* ... */ }
pub struct InMemoryUserRepository { /* ... */ }

// How to make UserService work with all?
```

**Solution: Trait**

```rust
#[async_trait]
pub trait UserRepositoryTrait: Send + Sync {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError>;
    async fn create(&self, dto: CreateUserDto) -> Result<User, AppError>;
    async fn update(&self, user: User) -> Result<User, AppError>;
    async fn delete(&self, id: Uuid) -> Result<(), AppError>;
}

// Implement for PostgreSQL
#[async_trait]
impl UserRepositoryTrait for PostgresUserRepository {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError> {
        sqlx::query_as!(User, "SELECT * FROM users WHERE id = $1", id)
            .fetch_optional(&self.pool)
            .await
            .map_err(Into::into)
    }
    // ...
}

// Implement for in-memory (testing)
#[async_trait]
impl UserRepositoryTrait for InMemoryUserRepository {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError> {
        Ok(self.users.lock().unwrap().get(&id).cloned())
    }
}
```

**Using trait in service:**

```rust
pub struct UserService {
    repository: Arc<dyn UserRepositoryTrait>,  // ← Trait object
}

impl UserService {
    pub fn new(repository: Arc<dyn UserRepositoryTrait>) -> Self {
        Self { repository }
    }
    
    pub async fn get_user(&self, id: Uuid) -> Result<User, AppError> {
        self.repository.find_by_id(id).await?  // Works with any impl
            .ok_or(AppError::NotFound("User not found".into()))
    }
}

// Usage
let postgres_repo = Arc::new(PostgresUserRepository::new(pool));
let service = UserService::new(postgres_repo);

// Or for testing
let mock_repo = Arc::new(InMemoryUserRepository::new());
let service = UserService::new(mock_repo);
```

### 5.2. #[async_trait] Macro

**Problem: Async in traits (not stable yet)**

```rust
// ❌ This doesn't compile (async trait not stable)
pub trait UserRepositoryTrait {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError>;
}
```

**Solution: async_trait macro**

```rust
use async_trait::async_trait;

#[async_trait]  // ← This macro transforms the trait
pub trait UserRepositoryTrait {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError>;
}

// Under the hood, transforms to:
pub trait UserRepositoryTrait {
    fn find_by_id(&self, id: Uuid) 
        -> Pin<Box<dyn Future<Output = Result<Option<User>, AppError>> + Send + '_>>;
}
```

### 5.3. Generics

**Static dispatch (monomorphization):**

```rust
pub struct UserService<R: UserRepositoryTrait> {
    repository: Arc<R>,  // ← Generic type
}

impl<R: UserRepositoryTrait> UserService<R> {
    pub fn new(repository: Arc<R>) -> Self {
        Self { repository }
    }
}

// Compiler generates separate code for each type:
// UserService_PostgresUserRepository { ... }
// UserService_MongoUserRepository { ... }
// ✅ Fast (no virtual dispatch)
// ❌ Code bloat
```

**Dynamic dispatch (trait objects):**

```rust
pub struct UserService {
    repository: Arc<dyn UserRepositoryTrait>,  // ← Trait object
}

// Single implementation
// ✅ Smaller binary
// ❌ Slightly slower (vtable lookup)
```

**When to use which:**
- Static dispatch: Performance-critical hot paths
- Dynamic dispatch: Flexibility, testing (recommended for most cases)

---

## 6. Lifetimes

### 6.1. Lifetime Basics

**Lifetime = How long a reference is valid**

```rust
{
    let r;                // ┐
    {                     // │ 'a
        let x = 5;        // │ ┐
        r = &x;           // │ │ 'b
    }                     // │ ┘ x dropped
    println!("{}", r);    // ❌ ERROR: r references dropped value
}                         // ┘
```

**Compiler error:**
```
error: `x` does not live long enough
```

**Fix:**
```rust
{
    let x = 5;            // ┐
    let r = &x;           // │ Both live same lifetime
    println!("{}", r);    // │
}                         // ┘ Both dropped together
```

### 6.2. Lifetime Annotations

**When compiler needs help:**

```rust
// ❌ Ambiguous: Does return reference x or y?
fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() { x } else { y }
}
// ERROR: missing lifetime specifier

// ✅ Explicit: Return has same lifetime as inputs
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

// Reads: "Returned reference lives as long as both x and y"
```

**Multiple lifetimes:**

```rust
fn first_word<'a, 'b>(x: &'a str, y: &'b str) -> &'a str {
    x.split_whitespace().next().unwrap()
}
// Return lifetime tied to x only, not y
```

### 6.3. Lifetimes trong Structs

```rust
// Struct holding reference needs lifetime
pub struct UserView<'a> {
    pub name: &'a str,  // ← Borrowed from somewhere
}

impl<'a> UserView<'a> {
    pub fn new(name: &'a str) -> Self {
        Self { name }
    }
}

// Usage
let user = User { name: String::from("Alice"), ... };
let view = UserView::new(&user.name);  // Borrow user.name
// view cannot outlive user
```

**Owned data (no lifetime):**

```rust
#[derive(Serialize)]
pub struct UserResponse {
    pub name: String,  // ← Owned, no lifetime needed
    pub email: String,
}

impl From<User> for UserResponse {
    fn from(user: User) -> Self {
        Self {
            name: user.name,     // Move ownership
            email: user.email,
        }
    }
}
// UserResponse can live independently
```

### 6.4. Lifetime Elision Rules

**Compiler infers lifetimes in common cases:**

```rust
// Written:
fn first_word(s: &str) -> &str { ... }

// Compiler infers:
fn first_word<'a>(s: &'a str) -> &'a str { ... }
```

**Elision rules:**
1. Each reference parameter gets its own lifetime
2. If one input lifetime, output gets same lifetime
3. If `&self` or `&mut self`, output gets lifetime of self

**Example:**
```rust
// Rule 2
fn first_word(s: &str) -> &str;
// Inferred: fn first_word<'a>(s: &'a str) -> &'a str;

// Rule 3
impl User {
    fn name(&self) -> &str;
    // Inferred: fn name<'a>(&'a self) -> &'a str;
}
```

---

## 7. Type System & Safety

### 7.1. Newtype Pattern (Type Safety)

**Problem: Primitive obsession**

```rust
fn create_user(email: String, password: String) -> User {
    // ...
}

// ❌ Easy to swap arguments
create_user(password, email);  // Compiles, but wrong!
```

**Solution: Newtype**

```rust
pub struct Email(String);
pub struct Password(String);

fn create_user(email: Email, password: Password) -> User {
    // ...
}

create_user(password, email);  // ✅ Compile error - type mismatch!
create_user(Email::new("..."), Password::new("..."));  // ✅ Correct
```

**With validation:**

```rust
pub struct Email(String);

impl Email {
    pub fn new(email: String) -> Result<Self, String> {
        if email.contains('@') {
            Ok(Email(email))
        } else {
            Err("Invalid email".into())
        }
    }
    
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

// Now Email is guaranteed valid
let email = Email::new("user@example.com")?;  // Validate once
// Everywhere else, Email type = proven valid
```

### 7.2. Option<T> (Null Safety)

**Rust doesn't have `null`**

```rust
// ❌ No null
let user: User = null;  // ERROR: no such thing

// ✅ Option<T>
let user: Option<User> = None;
```

**Safe null handling:**

```java
// Java (unsafe)
User user = findUser(id);
String email = user.getEmail();  // NullPointerException if null!
```

```rust
// Rust (safe)
let user: Option<User> = repository.find_by_id(id).await?;

// ❌ Can't use directly
let email = user.email;  // ERROR: user is Option<User>, not User

// ✅ Must handle None case
match user {
    Some(u) => println!("{}", u.email),  // Compile forces you to handle None
    None => println!("Not found"),
}

// Or
let email = user
    .map(|u| u.email)
    .unwrap_or_default();

// Or
let email = user.ok_or(AppError::NotFound)?.email;
```

### 7.3. Type-driven Development

**Example: User states**

```rust
// ❌ Using bool/enum (error-prone)
pub struct User {
    pub email: String,
    pub verified: bool,  // ← Easy to forget to check
}

fn send_email(user: &User) {
    if !user.verified {  // ← Must remember to check everywhere
        return;
    }
    // ...
}

// ✅ Using type system
pub struct UnverifiedUser {
    pub email: String,
}

pub struct VerifiedUser {
    pub email: String,
    pub verified_at: DateTime<Utc>,
}

// Cannot send email to unverified user
fn send_email(user: &VerifiedUser) {  // ← Type system enforces
    // No need to check - type guarantees verified
}

// Transition
impl UnverifiedUser {
    pub fn verify(self) -> VerifiedUser {
        VerifiedUser {
            email: self.email,
            verified_at: Utc::now(),
        }
    }
}
```

---

## 8. Memory Layout & Performance

### 8.1. Stack vs Heap

**Stack:**
```rust
let x = 5;              // Stack: 4 bytes
let y = true;           // Stack: 1 byte
let point = (10, 20);   // Stack: 8 bytes (2 x i32)

// Fast: Just move stack pointer
// Automatic cleanup
// Limited size (~8MB)
```

**Heap:**
```rust
let s = String::from("hello");  // Heap allocation

// Memory layout:
// Stack:
//   s: { ptr: 0x1234, len: 5, capacity: 5 }  // 24 bytes
// Heap (0x1234):
//   "hello"  // 5 bytes

// Slower: Allocator must find space
// Manual cleanup (via Drop)
// Unlimited size
```

### 8.2. Size of Types

```rust
use std::mem::size_of;

// Primitives (stack)
size_of::<i32>()      // 4 bytes
size_of::<bool>()     // 1 byte
size_of::<char>()     // 4 bytes (Unicode)

// Compound types
size_of::<Option<i32>>()  // 8 bytes (discriminant + value)
size_of::<Result<i32, String>>()  // 32 bytes

// Reference types
size_of::<&str>()        // 16 bytes (ptr + len) - fat pointer
size_of::<&[i32]>()      // 16 bytes (ptr + len) - fat pointer
size_of::<&i32>()        // 8 bytes (just ptr) - thin pointer

// Dynamic types
size_of::<String>()      // 24 bytes (ptr + len + capacity)
size_of::<Vec<i32>>()    // 24 bytes (ptr + len + capacity)
size_of::<Box<i32>>()    // 8 bytes (just ptr - data on heap)

// Arc
size_of::<Arc<i32>>()    // 8 bytes (ptr to heap ArcInner)
```

### 8.3. Zero-cost Abstractions

**Iterator example:**

```rust
// Imperative (manual loop)
let mut sum = 0;
for i in 0..100 {
    sum += i * 2;
}

// Functional (iterator)
let sum: i32 = (0..100)
    .map(|i| i * 2)
    .sum();

// Both compile to IDENTICAL assembly - zero cost!
```

**Generic specialization:**

```rust
// Generic function
fn process<T: MyTrait>(item: T) {
    item.process();
}

// Compiler generates separate functions:
fn process_TypeA(item: TypeA) { /* optimized for TypeA */ }
fn process_TypeB(item: TypeB) { /* optimized for TypeB */ }

// No runtime dispatch - zero cost!
```

---

## 9. Pattern Matching

### 9.1. Match Expression

```rust
let result = repository.find_by_id(id).await;

match result {
    Ok(Some(user)) => {
        println!("Found: {}", user.email);
    }
    Ok(None) => {
        println!("Not found");
    }
    Err(e) => {
        eprintln!("Error: {}", e);
    }
}
```

**Guard clauses:**

```rust
match user.age {
    age if age < 18 => println!("Minor"),
    age if age >= 18 && age < 65 => println!("Adult"),
    _ => println!("Senior"),
}
```

**Destructuring:**

```rust
struct User {
    id: Uuid,
    email: String,
    age: i32,
}

match user {
    User { age: 0..=17, .. } => println!("Minor"),
    User { email, age, .. } => println!("{} is {} years old", email, age),
}
```

### 9.2. if let (Shorter Match)

```rust
// Instead of:
match repository.find_by_id(id).await {
    Ok(Some(user)) => {
        println!("Found: {}", user.email);
    }
    _ => {}
}

// Use if let:
if let Ok(Some(user)) = repository.find_by_id(id).await {
    println!("Found: {}", user.email);
}
```

### 9.3. Enum Matching

```rust
#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    ValidationError(String),
    DatabaseError(sqlx::Error),
}

fn handle_error(err: AppError) -> StatusCode {
    match err {
        AppError::NotFound(_) => StatusCode::NOT_FOUND,
        AppError::ValidationError(_) => StatusCode::BAD_REQUEST,
        AppError::DatabaseError(_) => StatusCode::INTERNAL_SERVER_ERROR,
    }
}

// Compiler enforces exhaustiveness - must handle all variants!
```

---

## 10. Macros

### 10.1. sqlx Macros

**query! (compile-time checked):**

```rust
// Checks SQL at compile time!
let user = sqlx::query!(
    "SELECT id, email, full_name FROM users WHERE id = $1",
    id
)
.fetch_one(&pool)
.await?;

// Type-safe access
let email: String = user.email;  // ✅ Compiler knows type

// ❌ Typo caught at compile time
let user = sqlx::query!(
    "SELECT id, emaail FROM users WHERE id = $1",  // typo: emaail
    id
);
// Compile error: column "emaail" does not exist
```

**query_as! (map to struct):**

```rust
#[derive(Debug)]
struct User {
    pub id: Uuid,
    pub email: String,
}

let user = sqlx::query_as!(
    User,
    "SELECT id, email FROM users WHERE id = $1",
    id
)
.fetch_one(&pool)
.await?;

// Returns User struct directly
```

**How it works:**
1. Compile time: Connects to database (env var`DATABASE_URL`)
2. Runs `PREPARE` statement
3. Checks table Schema
4. Generates type-safe Rust code
5. ✅ Errors before runtime!

### 10.2. Derive Macros

```rust
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: Uuid,
    pub email: String,
}

// Generates:
// - impl Debug for User { ... }
// - impl Clone for User { ... }
// - impl Serialize for User { ... }
// - impl Deserialize for User { ... }
// - impl sqlx::FromRow for User { ... }
```

---

## Kết Luận

**Key Takeaways:**

1. ✅ **Ownership:** Each value has one owner, use Arc for shared ownership
2. ✅ **Borrowing:** `&T` for read-only, `&mut T` for mutable
3. ✅ **Arc:** Cheap cloning for shared state across threads/async tasks
4. ✅ **Async/Await:** State machines, non-blocking I/O
5. ✅ **Result<T, E>:** Explicit error handling, no exceptions
6. ✅ **Traits:** Abstraction without runtime cost (static dispatch)
7. ✅ **Lifetimes:** Compiler ensures references are valid
8. ✅ **Type System:** Compile-time safety, newtype pattern
9. ✅ **Pattern Matching:** Exhaustive, safe handling
10. ✅ **Macros:** Compile-time code generation, type safety

**Next Steps:**
- Run the project and see these concepts in action
- Experiment with changing types and see compiler errors
- Try adding new features using these patterns

---

**Self-check questions:**
1. Vì sao cần Arc thay vì clone PgPool?
2. async/await compile thành gì?
3. ? operator làm gì?
4. Trait vs struct khác nhau thế nào?
5. Lifetime annotation giải quyết vấn đề gì?
