# 🧩 Architecture Reasoning - CRUD User Project

> **Dự án:** 01-crud-user  
> **Mục tiêu:** Hiểu sâu về kiến trúc backend foundation với Rust + PostgreSQL

---

## 📚 Table of Contents

1. [Tổng Quan Kiến Trúc](#1-tổng-quan-kiến-trúc)
2. [Vì Sao Chọn Layered Architecture?](#2-vì-sao-chọn-layered-architecture)
3. [Chi Tiết Từng Layer](#3-chi-tiết-từng-layer)
4. [Luồng Chạy của API Request](#4-luồng-chạy-của-api-request)
5. [Dependency Injection Pattern](#5-dependency-injection-pattern)
6. [Error Handling Architecture](#6-error-handling-architecture)
7. [Configuration Management](#7-configuration-management)
8. [Ưu Điểm và Nhược Điểm](#8-ưu-điểm-và-nhược-điểm)
9. [So Sánh Với Các Pattern Khác](#9-so-sánh-với-các-pattern-khác)
10. [Khi Nào Cần Refactor?](#10-khi-nào-cần-refactor)

---

## 1. Tổng Quan Kiến Trúc

### 1.1. Cấu Trúc Thư Mục

```
01-crud-user/
├── Cargo.toml              # Dependencies & metadata
├── .env.example            # Environment variables template
├── README.md               # Project documentation
├── migrations/             # Database schema migrations
│   └── 001_create_users.sql
└── src/
    ├── main.rs            # Entry point - khởi tạo server
    ├── config.rs          # Configuration loading
    ├── db/                # Database layer
    │   ├── mod.rs
    │   └── connection.rs  # Connection pool setup
    ├── models/            # Data structures
    │   ├── mod.rs
    │   └── user.rs        # User model & DTOs
    ├── repositories/      # Data access layer
    │   ├── mod.rs
    │   └── user_repository.rs
    ├── services/          # Business logic layer
    │   ├── mod.rs
    │   └── user_service.rs
    ├── routes/            # HTTP handlers
    │   ├── mod.rs
    │   └── user_routes.rs
    └── utils/             # Cross-cutting concerns
        ├── mod.rs
        └── error.rs       # Error types & handling
```

### 1.2. Kiến Trúc Tổng Thể

Chúng ta sử dụng **Layered Architecture** (còn gọi là **N-Tier Architecture**):

```
┌─────────────────────────────────────────┐
│         HTTP Layer (Routes)             │  ← Axum handlers
│  - Nhận request                         │
│  - Validate input                       │
│  - Trả response                         │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│      Business Logic (Services)          │  ← Domain logic
│  - Orchestrate operations               │
│  - Apply business rules                 │
│  - Transaction coordination             │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│    Data Access Layer (Repositories)     │  ← Database operations
│  - CRUD operations                      │
│  - Query building                       │
│  - Data mapping                          │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│         Database (PostgreSQL)           │
│  - Data storage                         │
└─────────────────────────────────────────┘
```

---

## 2. Vì Sao Chọn Layered Architecture?

### 2.1. Separation of Concerns (Tách Biệt Trách Nhiệm)

**Vấn đề:** Nếu không tách layer, tất cả logic sẽ nằm chung trong một file:

```rust
// ❌ BAD: Tất cả logic trong một handler
async fn create_user(Json(data): Json<CreateUserRequest>) -> Result<Json<User>, StatusCode> {
    // HTTP logic
    if data.email.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }
    
    // Business logic
    let hashed_password = hash_password(&data.password);
    
    // Database logic
    let user = sqlx::query_as!(
        User,
        "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *",
        data.email,
        hashed_password
    )
    .fetch_one(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    
    Ok(Json(user))
}
```

**Vấn đề của code trên:**
1. ❌ Không thể test business logic độc lập
2. ❌ Không thể reuse logic ở chỗ khác (CLI, background job, etc.)
3. ❌ Khó đọc vì lẫn lộn nhiều concerns
4. ❌ Thay đổi database → phải sửa trực tiếp handler
5. ❌ Không thể swap database implementation (ví dụ: Redis cache)

**Giải pháp:** Tách thành các layers:

```rust
// ✅ GOOD: Tách rõ ràng

// routes/user_routes.rs - HTTP layer
async fn create_user_handler(
    State(service): State<Arc<UserService>>,
    Json(data): Json<CreateUserDto>,
) -> Result<Json<UserResponse>, AppError> {
    let user = service.create_user(data).await?;
    Ok(Json(user.into()))
}

// services/user_service.rs - Business logic layer
impl UserService {
    pub async fn create_user(&self, data: CreateUserDto) -> Result<User, AppError> {
        // Validate business rules
        self.validate_user_data(&data)?;
        
        // Apply business logic
        let hashed_password = self.hash_password(&data.password)?;
        
        // Delegate to repository
        self.repository.create(data.email, hashed_password).await
    }
}

// repositories/user_repository.rs - Data access layer
impl UserRepository {
    pub async fn create(&self, email: String, password: String) -> Result<User, AppError> {
        // Pure database operations
        sqlx::query_as!(/* ... */)
            .fetch_one(&self.pool)
            .await
            .map_err(Into::into)
    }
}
```

### 2.2. Testability (Khả Năng Test)

**Với layered architecture**, bạn có thể test từng layer độc lập:

```rust
// ✅ Test repository với real database
#[tokio::test]
async fn test_create_user_repository() {
    let pool = setup_test_db().await;
    let repo = UserRepository::new(pool);
    
    let user = repo.create("test@example.com", "hashed").await.unwrap();
    assert_eq!(user.email, "test@example.com");
}

// ✅ Test service với mock repository
#[tokio::test]
async fn test_create_user_service() {
    let mock_repo = MockUserRepository::new();
    mock_repo.expect_create()
        .returning(|_, _| Ok(User { /* ... */ }));
    
    let service = UserService::new(Arc::new(mock_repo));
    let result = service.create_user(/* ... */).await;
    assert!(result.is_ok());
}

// ✅ Test handler với mock service
#[tokio::test]
async fn test_create_user_handler() {
    let mock_service = MockUserService::new();
    let app = create_test_app(mock_service);
    
    let response = app
        .oneshot(Request::post("/users")/* ... */)
        .await
        .unwrap();
    
    assert_eq!(response.status(), StatusCode::CREATED);
}
```

### 2.3. Maintainability (Dễ Bảo Trì)

**Khi cần thay đổi**, bạn chỉ sửa đúng layer liên quan:

| Thay đổi | Layer cần sửa | Ví dụ |
|----------|---------------|-------|
| Database schema | Repository | Thêm column `phone_number` |
| Business rule | Service | Validate email phải có @ |
| API format | Routes | Thay đổi response JSON structure |
| Error message | Utils | Customize error messages |

**Ví dụ:** Thay đổi từ PostgreSQL → MongoDB

```rust
// ❌ Không có layer: Phải sửa khắp nơi
// ✅ Có layer: Chỉ cần implement lại Repository trait

// Định nghĩa trait (interface)
#[async_trait]
pub trait UserRepositoryTrait {
    async fn create(&self, email: String, password: String) -> Result<User, AppError>;
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError>;
    // ...
}

// PostgreSQL implementation (hiện tại)
pub struct PostgresUserRepository {
    pool: PgPool,
}

#[async_trait]
impl UserRepositoryTrait for PostgresUserRepository {
    async fn create(&self, email: String, password: String) -> Result<User, AppError> {
        sqlx::query_as!(/* PostgreSQL query */)
            .fetch_one(&self.pool)
            .await
            .map_err(Into::into)
    }
}

// MongoDB implementation (tương lai, không cần sửa service/routes)
pub struct MongoUserRepository {
    db: Database,
}

#[async_trait]
impl UserRepositoryTrait for MongoUserRepository {
    async fn create(&self, email: String, password: String) -> Result<User, AppError> {
        self.db.collection("users")
            .insert_one(/* MongoDB doc */, None)
            .await
            .map_err(Into::into)
    }
}
```

### 2.4. Reusability (Tái Sử Dụng)

Business logic trong **Service layer** có thể được sử dụng ở nhiều nơi:

```rust
// ✅ Web API
async fn create_user_handler(service: Arc<UserService>) {
    service.create_user(data).await
}

// ✅ CLI command
async fn cli_create_user(service: Arc<UserService>) {
    service.create_user(data).await
}

// ✅ Background job
async fn sync_users_job(service: Arc<UserService>) {
    for user_data in external_api.fetch_users() {
        service.create_user(user_data).await;
    }
}

// ✅ GraphQL resolver
async fn create_user_resolver(service: Arc<UserService>) {
    service.create_user(data).await
}
```

---

## 3. Chi Tiết Từng Layer

### 3.1. Routes Layer (HTTP Handlers)

**Trách nhiệm:**
- ✅ Parse HTTP request (headers, body, query params)
- ✅ Validate input format (JSON structure, required fields)
- ✅ Extract authentication info (JWT token, session)
- ✅ Call service layer
- ✅ Convert service result → HTTP response (status code, JSON body)
- ✅ Handle HTTP-specific errors (404, 400, 500)

**KHÔNG làm:**
- ❌ Business logic (validation rules, calculations)
- ❌ Database queries
- ❌ Complex data transformations

**Ví dụ:**

```rust
// routes/user_routes.rs
use axum::{
    extract::{Path, State},
    Json,
    http::StatusCode,
};

pub fn user_routes() -> Router<AppState> {
    Router::new()
        .route("/users", post(create_user))
        .route("/users/:id", get(get_user))
        .route("/users/:id", put(update_user))
        .route("/users/:id", delete(delete_user))
}

// Handler chỉ làm HTTP concerns
async fn create_user(
    State(service): State<Arc<UserService>>,
    Json(dto): Json<CreateUserDto>,
) -> Result<(StatusCode, Json<UserResponse>), AppError> {
    // 1. Validate HTTP input (Axum tự động deserialize JSON)
    // 2. Call service
    let user = service.create_user(dto).await?;
    
    // 3. Convert to HTTP response
    Ok((
        StatusCode::CREATED,  // 201 Created
        Json(UserResponse::from(user))
    ))
}

async fn get_user(
    State(service): State<Arc<UserService>>,
    Path(id): Path<Uuid>,
) -> Result<Json<UserResponse>, AppError> {
    let user = service.get_user(id).await?;
    Ok(Json(UserResponse::from(user)))
}
```

**Tại sao tách DTO và Response?**

```rust
// Input DTO - dữ liệu từ client
#[derive(Deserialize, Validate)]
pub struct CreateUserDto {
    #[validate(email)]
    pub email: String,
    
    #[validate(length(min = 8))]
    pub password: String,
    
    pub full_name: String,
}

// Domain model - internal representation
pub struct User {
    pub id: Uuid,
    pub email: String,
    pub password_hash: String,  // ← Khác với DTO
    pub full_name: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// Response DTO - dữ liệu trả về client
#[derive(Serialize)]
pub struct UserResponse {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub created_at: DateTime<Utc>,
    // ❌ KHÔNG có password_hash - bảo mật!
}

impl From<User> for UserResponse {
    fn from(user: User) -> Self {
        Self {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
        }
    }
}
```

### 3.2. Services Layer (Business Logic)

**Trách nhiệm:**
- ✅ Business validation (email unique, age >= 18, etc.)
- ✅ Business rules (discount calculation, workflow states)
- ✅ Orchestrate multiple repository calls
- ✅ Transaction coordination
- ✅ Domain calculations

**KHÔNG làm:**
- ❌ HTTP concerns (status codes, headers)
- ❌ Raw SQL queries
- ❌ Database connection management

**Ví dụ:**

```rust
// services/user_service.rs
pub struct UserService {
    repository: Arc<dyn UserRepositoryTrait>,
}

impl UserService {
    pub async fn create_user(&self, dto: CreateUserDto) -> Result<User, AppError> {
        // 1. Business validation
        self.validate_unique_email(&dto.email).await?;
        
        // 2. Business logic - hash password
        let password_hash = self.hash_password(&dto.password)?;
        
        // 3. Delegate to repository
        let user = self.repository.create(
            dto.email,
            password_hash,
            dto.full_name,
        ).await?;
        
        // 4. Additional business logic (e.g., send welcome email)
        self.send_welcome_email(&user).await?;
        
        Ok(user)
    }
    
    pub async fn update_user(
        &self,
        id: Uuid,
        dto: UpdateUserDto,
    ) -> Result<User, AppError> {
        // 1. Check exists
        let mut user = self.repository.find_by_id(id).await?
            .ok_or(AppError::NotFound("User not found".into()))?;
        
        // 2. Business rule: Email change requires re-verification
        if dto.email != user.email {
            user.email_verified = false;
        }
        
        // 3. Update
        user.email = dto.email;
        user.full_name = dto.full_name;
        user.updated_at = Utc::now();
        
        // 4. Save
        self.repository.update(user).await
    }
    
    // Private helper methods - business logic
    async fn validate_unique_email(&self, email: &str) -> Result<(), AppError> {
        if self.repository.email_exists(email).await? {
            return Err(AppError::Conflict("Email already exists".into()));
        }
        Ok(())
    }
    
    fn hash_password(&self, password: &str) -> Result<String, AppError> {
        use argon2::{Argon2, PasswordHasher};
        let salt = SaltString::generate(&mut OsRng);
        let argon2 = Argon2::default();
        
        argon2
            .hash_password(password.as_bytes(), &salt)
            .map(|hash| hash.to_string())
            .map_err(|_| AppError::InternalError("Failed to hash password".into()))
    }
}
```

**Transactions trong Service Layer:**

```rust
impl UserService {
    // Transaction coordination
    pub async fn create_user_with_profile(
        &self,
        user_dto: CreateUserDto,
        profile_dto: CreateProfileDto,
    ) -> Result<(User, Profile), AppError> {
        // Begin transaction
        let mut tx = self.repository.begin_transaction().await?;
        
        // 1. Create user
        let user = self.repository.create_in_tx(&mut tx, user_dto).await?;
        
        // 2. Create profile (requires user_id)
        let profile = self.profile_repository
            .create_in_tx(&mut tx, user.id, profile_dto)
            .await?;
        
        // 3. Commit or rollback on error
        tx.commit().await?;
        
        Ok((user, profile))
    }
}
```

### 3.3. Repositories Layer (Data Access)

**Trách nhiệm:**
- ✅ CRUD operations
- ✅ Build SQL queries
- ✅ Execute queries
- ✅ Map database rows → domain models
- ✅ Handle database errors

**KHÔNG làm:**
- ❌ Business validation
- ❌ Password hashing
- ❌ HTTP response formatting

**Ví dụ:**

```rust
// repositories/user_repository.rs
use sqlx::{PgPool, Row};

pub struct UserRepository {
    pool: PgPool,
}

impl UserRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
    
    pub async fn create(
        &self,
        email: String,
        password_hash: String,
        full_name: String,
    ) -> Result<User, AppError> {
        let user = sqlx::query_as!(
            User,
            r#"
            INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
            "#,
            Uuid::new_v4(),
            email,
            password_hash,
            full_name,
            Utc::now(),
            Utc::now(),
        )
        .fetch_one(&self.pool)
        .await
        .map_err(|e| AppError::from_sqlx_error(e))?;
        
        Ok(user)
    }
    
    pub async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, AppError> {
        let user = sqlx::query_as!(
            User,
            "SELECT * FROM users WHERE id = $1",
            id
        )
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| AppError::from_sqlx_error(e))?;
        
        Ok(user)
    }
    
    pub async fn find_by_email(&self, email: &str) -> Result<Option<User>, AppError> {
        let user = sqlx::query_as!(
            User,
            "SELECT * FROM users WHERE email = $1",
            email
        )
        .fetch_optional(&self.pool)
        .await?;
        
        Ok(user)
    }
    
    pub async fn update(&self, user: User) -> Result<User, AppError> {
        let updated = sqlx::query_as!(
            User,
            r#"
            UPDATE users
            SET email = $1, full_name = $2, updated_at = $3
            WHERE id = $4
            RETURNING *
            "#,
            user.email,
            user.full_name,
            Utc::now(),
            user.id,
        )
        .fetch_one(&self.pool)
        .await?;
        
        Ok(updated)
    }
    
    pub async fn delete(&self, id: Uuid) -> Result<(), AppError> {
        sqlx::query!("DELETE FROM users WHERE id = $1", id)
            .execute(&self.pool)
            .await?;
        
        Ok(())
    }
    
    // Query helper
    pub async fn email_exists(&self, email: &str) -> Result<bool, AppError> {
        let exists = sqlx::query_scalar!(
            "SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)",
            email
        )
        .fetch_one(&self.pool)
        .await?
        .unwrap_or(false);
        
        Ok(exists)
    }
}
```

**Tại sao không dùng ORM?** (như Diesel)

| Aspect | sqlx (chúng ta dùng) | Diesel (ORM) |
|--------|---------------------|--------------|
| **Type safety** | ✅ Compile-time checked | ✅ Compile-time checked |
| **SQL control** | ✅ Full control | ⚠️ Limited (DSL) |
| **Performance** | ✅ Minimal overhead | ⚠️ Abstraction cost |
| **Complex queries** | ✅ Easy (raw SQL) | ❌ Hard (limited DSL) |
| **Learning curve** | ✅ Just SQL | ❌ Learn DSL |
| **Flexibility** | ✅ High | ⚠️ Medium |

Chúng ta chọn `sqlx` vì:
1. ✅ Full control over SQL (learning database deeply)
2. ✅ Better for complex queries
3. ✅ Less magic, more explicit
4. ✅ Compile-time verification với `query_as!` macro

### 3.4. Models Layer (Domain Models & DTOs)

**Trách nhiệm:**
- ✅ Define domain entities
- ✅ Define DTOs (Data Transfer Objects)
- ✅ Serialization/Deserialization
- ✅ Basic field validation

**Ví dụ:**

```rust
// models/user.rs
use serde::{Deserialize, Serialize};
use validator::Validate;
use chrono::{DateTime, Utc};
use uuid::Uuid;

// Domain model - represents database table
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: Uuid,
    pub email: String,
    pub password_hash: String,
    pub full_name: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// Input DTO - for creating user
#[derive(Debug, Deserialize, Validate)]
pub struct CreateUserDto {
    #[validate(email(message = "Invalid email format"))]
    pub email: String,
    
    #[validate(length(min = 8, message = "Password must be at least 8 characters"))]
    pub password: String,
    
    #[validate(length(min = 1, max = 100))]
    pub full_name: String,
}

// Input DTO - for updating user
#[derive(Debug, Deserialize, Validate)]
pub struct UpdateUserDto {
    #[validate(email)]
    pub email: Option<String>,
    
    pub full_name: Option<String>,
}

// Output DTO - for API responses
#[derive(Debug, Serialize)]
pub struct UserResponse {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub created_at: DateTime<Utc>,
}

impl From<User> for UserResponse {
    fn from(user: User) -> Self {
        Self {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
        }
    }
}
```

### 3.5. Utils Layer (Cross-Cutting Concerns)

**Trách nhiệm:**
- ✅ Error types & handling
- ✅ Common utilities (date formatting, string manipulation)
- ✅ Logging helpers
- ✅ Validation helpers

**Ví dụ:**

```rust
// utils/error.rs
use axum::{
    response::{IntoResponse, Response},
    http::StatusCode,
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),
    
    #[error("Not found: {0}")]
    NotFound(String),
    
    #[error("Validation error: {0}")]
    ValidationError(String),
    
    #[error("Conflict: {0}")]
    Conflict(String),
    
    #[error("Internal error: {0}")]
    InternalError(String),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            AppError::DatabaseError(e) => {
                tracing::error!("Database error: {:?}", e);
                (StatusCode::INTERNAL_SERVER_ERROR, "Internal server error")
            }
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg.as_str()),
            AppError::ValidationError(msg) => (StatusCode::BAD_REQUEST, msg.as_str()),
            AppError::Conflict(msg) => (StatusCode::CONFLICT, msg.as_str()),
            AppError::InternalError(msg) => (StatusCode::INTERNAL_SERVER_ERROR, msg.as_str()),
        };
        
        let body = Json(json!({
            "error": error_message,
        }));
        
        (status, body).into_response()
    }
}

// Helper để convert sqlx error
impl AppError {
    pub fn from_sqlx_error(e: sqlx::Error) -> Self {
        match &e {
            sqlx::Error::RowNotFound => AppError::NotFound("Resource not found".into()),
            sqlx::Error::Database(db_err) => {
                if let Some(constraint) = db_err.constraint() {
                    AppError::Conflict(format!("Constraint violation: {}", constraint))
                } else {
                    AppError::DatabaseError(e)
                }
            }
            _ => AppError::DatabaseError(e),
        }
    }
}
```

---

## 4. Luồng Chạy của API Request

Hãy xem chi tiết luồng xử lý một request `POST /users`:

```
1. Client gửi request
   ↓
   POST /users
   Content-Type: application/json
   {
     "email": "user@example.com",
     "password": "secretpass",
     "full_name": "John Doe"
   }

2. Axum Router
   ↓
   - Match route: POST /users → create_user handler
   - Extract State (AppState chứa services)
   - Deserialize JSON → CreateUserDto

3. Routes Layer (create_user_handler)
   ↓
   - Validate JSON structure (Axum + serde)
   - Extract service from State
   - Call service.create_user(dto)

4. Services Layer (UserService::create_user)
   ↓
   - Business validation: email unique?
   - Hash password (argon2)
   - Call repository.create(email, hash, name)

5. Repositories Layer (UserRepository::create)
   ↓
   - Build SQL query
   - Execute: INSERT INTO users ...
   - Fetch result
   - Map Row → User model

6. PostgreSQL Database
   ↓
   - Execute INSERT
   - Check constraints (email unique)
   - Return inserted row

7. Back to Repository
   ↓
   - Convert Row → User struct
   - Return Ok(user)

8. Back to Service
   ↓
   - Optional: Send welcome email
   - Return Ok(user)

9. Back to Handler
   ↓
   - Convert User → UserResponse (remove password_hash)
   - Return (StatusCode::CREATED, Json(response))

10. Axum Framework
    ↓
    - Serialize UserResponse → JSON
    - Set headers (Content-Type: application/json)
    - Send HTTP response

11. Client nhận response
    ↓
    HTTP/1.1 201 Created
    Content-Type: application/json
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "user@example.com",
      "full_name": "John Doe",
      "created_at": "2024-01-15T10:30:00Z"
    }
```

**Chi tiết từng bước:**

### Bước 3: Routes Layer

```rust
async fn create_user(
    State(app_state): State<AppState>,  // ← Extract app state (DI container)
    Json(dto): Json<CreateUserDto>,     // ← Deserialize JSON → DTO
) -> Result<(StatusCode, Json<UserResponse>), AppError> {
    // Bước 1: Validate DTO (validator crate)
    dto.validate()
        .map_err(|e| AppError::ValidationError(e.to_string()))?;
    
    // Bước 2: Call service
    let user = app_state.user_service.create_user(dto).await?;
    
    // Bước 3: Convert to response
    Ok((
        StatusCode::CREATED,
        Json(UserResponse::from(user))
    ))
}
```

### Bước 4: Services Layer

```rust
pub async fn create_user(&self, dto: CreateUserDto) -> Result<User, AppError> {
    // Bước 1: Validate business rules
    if self.repository.find_by_email(&dto.email).await?.is_some() {
        return Err(AppError::Conflict("Email already exists".into()));
    }
    
    // Bước 2: Hash password (pure logic)
    let password_hash = argon2::hash_password(&dto.password)
        .map_err(|_| AppError::InternalError("Hash failed".into()))?;
    
    // Bước 3: Create user via repository
    let user = self.repository.create(
        dto.email,
        password_hash,
        dto.full_name,
    ).await?;
    
    // Bước 4: Additional business logic
    tracing::info!("User created: {}", user.id);
    
    Ok(user)
}
```

### Bước 5: Repositories Layer

```rust
pub async fn create(
    &self,
    email: String,
    password_hash: String,
    full_name: String,
) -> Result<User, AppError> {
    // Build & execute query
    let user = sqlx::query_as!(
        User,
        r#"
        INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at)
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING *
        "#,
        Uuid::new_v4(),  // Generate ID
        email,
        password_hash,
        full_name,
    )
    .fetch_one(&self.pool)  // Execute query
    .await
    .map_err(AppError::from_sqlx_error)?;  // Convert error
    
    Ok(user)
}
```

---

## 5. Dependency Injection Pattern

### 5.1. Vấn Đề: Hard-coded Dependencies

```rust
// ❌ BAD: Service tạo ra repository của nó
impl UserService {
    pub fn new() -> Self {
        let pool = /* get pool somehow */;
        let repository = UserRepository::new(pool);
        Self { repository }
    }
}
```

**Vấn đề:**
- ❌ Không thể test với mock repository
- ❌ Coupling cao
- ❌ Không thể swap implementation

### 5.2. Giải Pháp: Constructor Injection

```rust
// ✅ GOOD: Inject dependencies qua constructor
impl UserService {
    pub fn new(repository: Arc<UserRepository>) -> Self {
        Self { repository }
    }
}

// Trong main.rs
let pool = create_pool().await;
let repository = Arc::new(UserRepository::new(pool));
let service = Arc::new(UserService::new(repository));
```

### 5.3. AppState Pattern (Service Locator)

```rust
// Tất cả services trong một struct
#[derive(Clone)]
pub struct AppState {
    pub user_service: Arc<UserService>,
    pub auth_service: Arc<AuthService>,
    // ... more services
}

// Setup trong main.rs
#[tokio::main]
async fn main() {
    // 1. Setup infrastructure
    let pool = create_pool().await;
    
    // 2. Create repositories
    let user_repo = Arc::new(UserRepository::new(pool.clone()));
    
    // 3. Create services (inject repositories)
    let user_service = Arc::new(UserService::new(user_repo));
    let auth_service = Arc::new(AuthService::new(user_service.clone()));
    
    // 4. Create app state
    let state = AppState {
        user_service,
        auth_service,
    };
    
    // 5. Create router
    let app = Router::new()
        .route("/users", post(create_user))
        .with_state(state);  // ← Inject state vào tất cả handlers
    
    // 6. Start server
    axum::Server::bind(&addr)
        .serve(app.into_make_service())
        .await
        .unwrap();
}
```

**Trong handler, extract state:**

```rust
async fn create_user(
    State(state): State<AppState>,  // ← Axum extract AppState
    Json(dto): Json<CreateUserDto>,
) -> Result<Json<UserResponse>, AppError> {
    // Access services từ state
    let user = state.user_service.create_user(dto).await?;
    Ok(Json(user.into()))
}
```

**Tại sao dùng `Arc`?**

```rust
// Arc = Atomic Reference Counted
// Cho phép share ownership across async tasks/threads

let service = Arc::new(UserService::new());

// Clone Arc (cheap - chỉ increment counter)
let service_clone1 = service.clone();
let service_clone2 = service.clone();

// Cả 3 biến đều trỏ tới cùng một UserService instance
// Khi tất cả Arc đều drop, UserService mới được deallocate
```

---

## 6. Error Handling Architecture

### 6.1. Centralized Error Type

```rust
#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),
    
    #[error("Not found: {0}")]
    NotFound(String),
    
    #[error("Validation error: {0}")]
    ValidationError(String),
    
    #[error("Conflict: {0}")]
    Conflict(String),
    
    #[error("Internal error: {0}")]
    InternalError(String),
}
```

**Ưu điểm:**
- ✅ Tất cả errors đều qua một type
- ✅ Có thể convert sang HTTP response
- ✅ Dễ thêm error types mới
- ✅ Type-safe error handling

### 6.2. Error Conversion

```rust
// Tự động convert sqlx::Error → AppError
#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),  // ← #[from] auto implements From trait
}

// Bây giờ có thể dùng ? operator
let user = repository.find_by_id(id).await?;  // sqlx::Error tự động → AppError
```

### 6.3. HTTP Response Mapping

```rust
impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AppError::NotFound(_) => (StatusCode::NOT_FOUND, self.to_string()),
            AppError::ValidationError(_) => (StatusCode::BAD_REQUEST, self.to_string()),
            AppError::Conflict(_) => (StatusCode::CONFLICT, self.to_string()),
            AppError::DatabaseError(_) => {
                tracing::error!("Database error: {:?}", self);
                (StatusCode::INTERNAL_SERVER_ERROR, "Internal error".into())
            }
            _ => (StatusCode::INTERNAL_SERVER_ERROR, "Internal error".into()),
        };
        
        (status, Json(json!({ "error": message }))).into_response()
    }
}
```

**Usage:**

```rust
async fn get_user(id: Uuid) -> Result<Json<User>, AppError> {
    let user = service.get_user(id).await?;  // ← Return AppError if fails
    Ok(Json(user))
}
// Axum tự động gọi into_response() để convert AppError → HTTP response
```

---

## 7. Configuration Management

### 7.1. Environment Variables

```rust
// config.rs
use dotenvy::dotenv;
use std::env;

#[derive(Debug, Clone)]
pub struct Config {
    pub database_url: String,
    pub server_host: String,
    pub server_port: u16,
    pub jwt_secret: String,
    pub log_level: String,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        dotenv().ok();  // Load .env file
        
        Ok(Self {
            database_url: env::var("DATABASE_URL")
                .map_err(|_| "DATABASE_URL must be set")?,
            
            server_host: env::var("SERVER_HOST")
                .unwrap_or_else(|_| "127.0.0.1".into()),
            
            server_port: env::var("SERVER_PORT")
                .unwrap_or_else(|_| "3000".into())
                .parse()
                .map_err(|_| "Invalid SERVER_PORT")?,
            
            jwt_secret: env::var("JWT_SECRET")
                .map_err(|_| "JWT_SECRET must be set")?,
            
            log_level: env::var("RUST_LOG")
                .unwrap_or_else(|_| "info".into()),
        })
    }
}
```

### 7.2. Usage

```rust
// main.rs
#[tokio::main]
async fn main() {
    // Load config
    let config = Config::from_env().expect("Failed to load config");
    
    // Setup tracing
    tracing_subscriber::fmt()
        .with_env_filter(config.log_level.clone())
        .init();
    
    // Create database pool
    let pool = PgPoolOptions::new()
        .connect(&config.database_url)
        .await
        .expect("Failed to connect to database");
    
    // ...
}
```

---

## 8. Ưu Điểm và Nhược Điểm

### 8.1. Ưu Điểm

| Aspect | Benefit |
|--------|---------|
| **Separation of Concerns** | Mỗi layer có trách nhiệm rõ ràng |
| **Testability** | Test từng layer độc lập |
| **Maintainability** | Dễ tìm và sửa bugs |
| **Scalability** | Dễ thêm features mới |
| **Reusability** | Logic có thể dùng lại |
| **Team collaboration** | Nhiều người làm song song |
| **Technology independence** | Dễ thay đổi database/framework |

### 8.2. Nhược Điểm

| Aspect | Drawback | Mitigation |
|--------|----------|------------|
| **Boilerplate** | Nhiều files, nhiều code | Chấp nhận - clarity > brevity |
| **Over-engineering** | Có thể phức tạp cho app nhỏ | Bắt đầu đơn giản, tách dần |
| **Performance** | Layer abstraction overhead (minimal) | Compiler optimize rất tốt |
| **Learning curve** | Cần hiểu pattern | Đó là mục tiêu học! |

---

## 9. So Sánh Với Các Pattern Khác

### 9.1. Layered vs MVC (Model-View-Controller)

| Aspect | Layered (chúng ta dùng) | MVC |
|--------|------------------------|-----|
| **Structure** | Routes → Services → Repositories | Controller → Model → View |
| **Business Logic** | Service layer | Controller (mixed) |
| **Data Access** | Repository layer | Model |
| **Presentation** | JSON API | HTML Views |
| **Best for** | API backends | Web apps with UI |

### 9.2. Layered vs Clean Architecture

**Clean Architecture** (Uncle Bob):
```
┌─────────────────────────────────┐
│     Frameworks & Drivers        │  ← Axum, sqlx (outer)
│  ┌───────────────────────────┐  │
│  │  Interface Adapters       │  │  ← Routes, Repositories
│  │  ┌─────────────────────┐  │  │
│  │  │  Use Cases          │  │  │  ← Services (business logic)
│  │  │  ┌───────────────┐  │  │  │
│  │  │  │   Entities    │  │  │  │  ← Domain models
│  │  │  └───────────────┘  │  │  │
│  │  └─────────────────────┘  │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘

Dependency rule: Inner layers don't depend on outer layers
```

**Layered Architecture** (chúng ta):
```
Routes → Services → Repositories → Database
(dependency flow is clear but simpler)
```

| Aspect | Layered | Clean Architecture |
|--------|---------|-------------------|
| **Complexity** | Simpler | More complex |
| **Flexibility** | Good | Excellent |
| **Testability** | Good | Excellent |
| **Learning curve** | Easy | Steep |
| **Best for** | Most projects | Large, complex domains |

**Khi nào dùng Clean Architecture?**
- ✅ Domain logic cực kỳ phức tạp
- ✅ Cần tách hoàn toàn khỏi framework
- ✅ Có nhiều use cases phức tạp
- ❌ Small-medium projects (over-engineering)

### 9.3. Layered vs Hexagonal (Ports & Adapters)

**Hexagonal Architecture:**
```
         ┌─────────────────┐
         │   Adapters      │  ← API, CLI, etc.
         │  (Ports)        │
         └────────┬────────┘
                  │
         ┌────────▼────────┐
         │   Application   │  ← Use cases
         │   (Core)        │
         └────────┬────────┘
                  │
         ┌────────▼────────┐
         │   Adapters      │  ← Database, External APIs
         │  (Ports)        │
         └─────────────────┘
```

Similar to our approach, but emphasizes **ports (interfaces)** more.

---

## 10. Khi Nào Cần Refactor?

### 10.1. Warning Signs

**🚨 Thời điểm cần tách layer:**

```rust
// ❌ Code smell: Handler có business logic
async fn create_order(Json(data): Json<CreateOrder>) -> Result<Json<Order>> {
    // Business logic trong handler = BAD
    let total = data.items.iter().map(|i| i.price * i.quantity).sum();
    
    if total < 10.0 {
        return Err("Minimum order: $10");
    }
    
    // Database query trong handler = BAD
    let order = sqlx::query!("INSERT INTO orders ...")
        .fetch_one(&pool)
        .await?;
    
    Ok(Json(order))
}
```

**✅ Refactor thành:**

```rust
// Handler: Chỉ HTTP concerns
async fn create_order_handler(
    State(service): State<Arc<OrderService>>,
    Json(data): Json<CreateOrderDto>,
) -> Result<Json<OrderResponse>, AppError> {
    let order = service.create_order(data).await?;
    Ok(Json(order.into()))
}

// Service: Business logic
impl OrderService {
    pub async fn create_order(&self, data: CreateOrderDto) -> Result<Order, AppError> {
        let total = self.calculate_total(&data.items);
        self.validate_minimum_order(total)?;
        self.repository.create(data).await
    }
    
    fn calculate_total(&self, items: &[OrderItem]) -> f64 {
        items.iter().map(|i| i.price * i.quantity).sum()
    }
    
    fn validate_minimum_order(&self, total: f64) -> Result<(), AppError> {
        if total < 10.0 {
            return Err(AppError::ValidationError("Minimum order: $10".into()));
        }
        Ok(())
    }
}
```

### 10.2. Progression Path

**1. Prototype (≤ 100 LOC):** Tất cả trong `main.rs` - OK!

**2. Small app (100-500 LOC):** Tách routes và models - OK!

**3. Medium app (500-2000 LOC):** Tách đầy đủ layers (hiện tại) - RECOMMENDED!

**4. Large app (2000+ LOC):** Consider Clean Architecture / Domain-Driven Design

---

## Kết Luận

**Layered Architecture** là foundation pattern **cực kỳ quan trọng** cho backend development.

**Key Takeaways:**
1. ✅ **Separation of Concerns** = Mỗi layer một trách nhiệm
2. ✅ **Routes** = HTTP → Service
3. ✅ **Services** = Business logic
4. ✅ **Repositories** = Database operations
5. ✅ **Dependency Injection** = Testable, flexible
6. ✅ **Error Handling** = Centralized AppError

**Next Steps:**
- Đọc tiếp **DATABASE-REASONING.md** để hiểu database design
- Đọc **RUST-REASONING.md** để hiểu Rust-specific patterns
- Chạy code để thấy luồng thực tế

---

**Câu hỏi để tự kiểm tra:**
1. Vì sao không nên có business logic trong routes?
2. Repository và Service khác nhau như thế nào?
3. Khi nào dùng Arc<T>?
4. Error handling trong từng layer như thế nào?
5. Dependency Injection giải quyết vấn đề gì?
