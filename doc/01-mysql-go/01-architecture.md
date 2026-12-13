# 01. Architecture - MySQL Go với Clean Architecture

## Overview

Dự án MySQL Go sử dụng **Clean Architecture** (còn gọi là Hexagonal Architecture hoặc Ports and Adapters) để tổ chức code. Kiến trúc này tách biệt rõ ràng các concerns và đảm bảo business logic không phụ thuộc vào infrastructure (database, HTTP framework).

## Mục Đích

- Hiểu cách Clean Architecture được áp dụng trong Go
- Phân tích từng layer và trách nhiệm của nó
- Hiểu dependency flow và dependency inversion
- Hiểu cách GORM tích hợp vào Clean Architecture

## Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu Clean Architecture và các layers
- ✅ Hiểu dependency rule và dependency inversion
- ✅ Hiểu cách tổ chức code trong Go project
- ✅ Hiểu cách GORM được sử dụng trong repository layer
- ✅ Hiểu các design patterns được sử dụng

## Prerequisites

- Kiến thức cơ bản về Go
- Hiểu về HTTP và REST APIs
- Hiểu về databases và SQL

## Key Takeaways

1. **Clean Architecture** tách biệt business logic khỏi infrastructure
2. **Dependency Rule**: Dependencies chỉ hướng vào trong (inward)
3. **Repository Pattern** abstract database operations
4. **Dependency Injection** giúp code dễ test và maintain

---

## System Overview

Dự án này là một REST API backend với các tính năng CRUD cho Users và Posts, sử dụng MySQL làm database và GORM làm ORM.

```mermaid
graph TB
    Client[Client Application] -->|HTTP Requests| API[Gin HTTP Server]
    API --> Handler[Handler Layer]
    Handler --> Usecase[Usecase Layer]
    Usecase --> Repository[Repository Layer]
    Repository --> GORM[GORM ORM]
    GORM --> MySQL[(MySQL Database)]
    
    style Client fill:#e1f5ff
    style API fill:#fff4e1
    style Handler fill:#ffe1f5
    style Usecase fill:#e1ffe1
    style Repository fill:#f5e1ff
    style GORM fill:#ffe1e1
    style MySQL fill:#e1e1ff
```

---

## Clean Architecture Layers

Clean Architecture chia ứng dụng thành các layers đồng tâm, mỗi layer có trách nhiệm riêng:

```mermaid
graph TB
    subgraph "Outer Layers - Infrastructure"
        Handler[Handler Layer<br/>HTTP Request/Response]
        Repository[Repository Layer<br/>Database Operations]
    end
    
    subgraph "Inner Layers - Business Logic"
        Usecase[Usecase Layer<br/>Business Rules]
        Domain[Domain Layer<br/>Entities & Interfaces]
    end
    
    Handler -->|depends on| Usecase
    Usecase -->|depends on| Domain
    Repository -->|implements| Domain
    
    style Handler fill:#ffcccc
    style Repository fill:#ffcccc
    style Usecase fill:#ccffcc
    style Domain fill:#ccccff
```

### Layer Responsibilities

#### 1. Domain Layer (Innermost)

**Trách nhiệm:**
- Định nghĩa business entities (User, Post)
- Định nghĩa repository interfaces
- Chứa business rules cơ bản
- **KHÔNG** phụ thuộc vào bất kỳ layer nào khác

**Files:**
- `internal/domain/user.go`
- `internal/domain/post.go`

**Ví dụ:**

```go
// Domain entity - pure business logic
type User struct {
    ID        uint
    Email     string
    Username  string
    FirstName string
    LastName  string
    Password  string
    IsActive  bool
    CreatedAt time.Time
    UpdatedAt time.Time
    Posts     []Post // Relationship
}

// Repository interface - abstraction
type UserRepository interface {
    Create(user *User) error
    GetByID(id uint) (*User, error)
    // ... other methods
}
```

#### 2. Usecase Layer (Business Logic)

**Trách nhiệm:**
- Chứa business logic và business rules
- Orchestrate repository calls
- Validate business rules
- **Chỉ phụ thuộc vào Domain layer**

**Files:**
- `internal/usecase/user_usecase.go`
- `internal/usecase/post_usecase.go`

**Ví dụ:**

```go
type userUsecase struct {
    userRepo domain.UserRepository // Interface, not concrete type
}

func (u *userUsecase) CreateUser(email, username, firstName, lastName, password string) (*domain.User, error) {
    // Business logic validation
    if email == "" {
        return nil, errors.New("email is required")
    }
    
    // Check if email already exists
    existingUser, _ := u.userRepo.GetByEmail(email)
    if existingUser != nil {
        return nil, errors.New("email already exists")
    }
    
    // Create user
    user := &domain.User{
        Email:     email,
        Username:  username,
        // ...
    }
    
    return user, u.userRepo.Create(user)
}
```

#### 3. Repository Layer (Data Access)

**Trách nhiệm:**
- Implement repository interfaces từ Domain layer
- Chứa tất cả database operations
- Sử dụng GORM để interact với MySQL
- **Phụ thuộc vào Domain layer (interfaces)**

**Files:**
- `internal/repository/user_repository.go`
- `internal/repository/post_repository.go`

**Ví dụ:**

```go
type userRepository struct {
    db *gorm.DB // GORM instance
}

func NewUserRepository(db *gorm.DB) domain.UserRepository {
    return &userRepository{db: db}
}

func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}

func (r *userRepository) GetByID(id uint) (*domain.User, error) {
    var user domain.User
    err := r.db.First(&user, id).Error
    if err != nil {
        return nil, err
    }
    return &user, nil
}
```

#### 4. Handler Layer (HTTP Interface)

**Trách nhiệm:**
- Handle HTTP requests và responses
- Convert HTTP requests thành usecase calls
- Convert usecase results thành HTTP responses
- Input validation (HTTP level)
- **Phụ thuộc vào Usecase layer**

**Files:**
- `internal/handler/user_handler.go`
- `internal/handler/post_handler.go`

**Ví dụ:**

```go
type UserHandler struct {
    userUsecase usecase.UserUsecase // Interface
}

func (h *UserHandler) CreateUser(c *gin.Context) {
    var req CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    
    user, err := h.userUsecase.CreateUser(
        req.Email,
        req.Username,
        req.FirstName,
        req.LastName,
        req.Password,
    )
    
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    
    c.JSON(http.StatusCreated, gin.H{"data": user})
}
```

---

## Dependency Flow

### Dependency Rule

**Quy tắc quan trọng nhất của Clean Architecture:**

> Dependencies chỉ được hướng vào trong (inward). Outer layers phụ thuộc vào inner layers, nhưng inner layers KHÔNG phụ thuộc vào outer layers.

```mermaid
graph LR
    Handler -->|depends on| Usecase
    Usecase -->|depends on| Domain
    Repository -->|implements| Domain
    Repository -->|depends on| Domain
    
    style Domain fill:#ccccff
    style Usecase fill:#ccffcc
    style Handler fill:#ffcccc
    style Repository fill:#ffcccc
```

### Dependency Inversion

Domain layer định nghĩa **interfaces**, Repository layer **implement** các interfaces đó:

```mermaid
classDiagram
    class UserRepository {
        <<interface>>
        Create(user *User) error
        GetByID(id uint) (*User, error)
        GetByEmail(email string) (*User, error)
    }
    
    class userRepository {
        -db *gorm.DB
        +Create(user *User) error
        +GetByID(id uint) (*User, error)
        +GetByEmail(email string) (*User, error)
    }
    
    class userUsecase {
        -userRepo UserRepository
        +CreateUser(...) (*User, error)
    }
    
    UserRepository <|.. userRepository : implements
    userUsecase --> UserRepository : depends on interface
```

**Lợi ích:**
- Usecase không cần biết về GORM hay MySQL
- Có thể thay đổi database implementation mà không ảnh hưởng business logic
- Dễ dàng test bằng cách mock repository interface

---

## Component Diagram

```mermaid
graph TB
    subgraph "HTTP Layer"
        Router[Router<br/>Gin Router]
        UserHandler[UserHandler]
        PostHandler[PostHandler]
    end
    
    subgraph "Business Logic Layer"
        UserUsecase[UserUsecase]
        PostUsecase[PostUsecase]
    end
    
    subgraph "Data Access Layer"
        UserRepo[UserRepository<br/>Implementation]
        PostRepo[PostRepository<br/>Implementation]
    end
    
    subgraph "Domain Layer"
        UserEntity[User Entity]
        PostEntity[Post Entity]
        UserRepoInterface[UserRepository<br/>Interface]
        PostRepoInterface[PostRepository<br/>Interface]
    end
    
    subgraph "Infrastructure"
        GORM[GORM ORM]
        MySQL[(MySQL Database)]
    end
    
    Router --> UserHandler
    Router --> PostHandler
    UserHandler --> UserUsecase
    PostHandler --> PostUsecase
    UserUsecase --> UserRepoInterface
    PostUsecase --> PostRepoInterface
    UserRepoInterface <|.. UserRepo
    PostRepoInterface <|.. PostRepo
    UserRepo --> GORM
    PostRepo --> GORM
    GORM --> MySQL
    UserUsecase --> PostRepoInterface
    
    style UserEntity fill:#ccccff
    style PostEntity fill:#ccccff
    style UserRepoInterface fill:#ccccff
    style PostRepoInterface fill:#ccccff
```

---

## Project Structure

```
mysql-go-project/
├── cmd/
│   └── api/
│       └── main.go              # Application entry point
├── internal/
│   ├── config/                  # Configuration management
│   │   └── config.go
│   ├── database/                # Database connection & migration
│   │   └── database.go
│   ├── domain/                  # Domain entities & interfaces
│   │   ├── user.go
│   │   └── post.go
│   ├── repository/              # Data access layer
│   │   ├── user_repository.go
│   │   ├── post_repository.go
│   │   └── *_test.go
│   ├── usecase/                 # Business logic layer
│   │   ├── user_usecase.go
│   │   ├── post_usecase.go
│   │   └── *_test.go
│   ├── handler/                 # HTTP handlers
│   │   ├── user_handler.go
│   │   └── post_handler.go
│   └── router/                  # Routing
│       └── router.go
├── docker/
│   └── mysql/
│       └── init.sql
├── docker-compose.yml
├── go.mod
└── README.md
```

### Directory Explanation

#### `cmd/api/main.go`
- **Entry point** của application
- Khởi tạo database connection
- Chạy migrations
- Setup dependencies (repositories, usecases, handlers)
- Start HTTP server
- Handle graceful shutdown

#### `internal/config/`
- Load environment variables
- Validate configuration
- Setup logger

#### `internal/database/`
- Database connection setup với GORM
- Connection pool configuration
- Migration logic

#### `internal/domain/`
- **Pure business entities** (User, Post)
- **Repository interfaces** (UserRepository, PostRepository)
- Không có dependencies đến infrastructure

#### `internal/repository/`
- Implement repository interfaces
- Sử dụng GORM để interact với MySQL
- Chứa tất cả SQL queries và database operations

#### `internal/usecase/`
- Business logic và business rules
- Orchestrate repository calls
- Validation logic

#### `internal/handler/`
- HTTP request/response handling
- Convert HTTP requests thành usecase calls
- Error handling và HTTP status codes

#### `internal/router/`
- Route definitions
- Middleware setup
- Route grouping

---

## Design Patterns

### 1. Repository Pattern

**Mục đích:** Abstract database operations khỏi business logic

**Implementation:**

```go
// Domain layer - Interface
type UserRepository interface {
    Create(user *User) error
    GetByID(id uint) (*User, error)
}

// Repository layer - Implementation
type userRepository struct {
    db *gorm.DB
}

func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}
```

**Lợi ích:**
- Business logic không phụ thuộc vào database implementation
- Dễ dàng test bằng cách mock interface
- Có thể thay đổi database mà không ảnh hưởng business logic

### 2. Dependency Injection

**Mục đích:** Inject dependencies qua constructors

**Implementation:**

```go
// Constructor injects dependencies
func NewUserUsecase(userRepo domain.UserRepository) UserUsecase {
    return &userUsecase{userRepo: userRepo}
}

// Usage in main.go
userRepo := repository.NewUserRepository(db)
userUsecase := usecase.NewUserUsecase(userRepo)
userHandler := handler.NewUserHandler(userUsecase)
```

**Lợi ích:**
- Dễ dàng test bằng cách inject mock dependencies
- Dependencies rõ ràng và explicit
- Dễ dàng thay đổi implementations

### 3. Factory Pattern

**Mục đích:** Tạo instances của repositories và usecases

**Implementation:**

```go
// Factory functions
func NewUserRepository(db *gorm.DB) domain.UserRepository {
    return &userRepository{db: db}
}

func NewUserUsecase(userRepo domain.UserRepository) UserUsecase {
    return &userUsecase{userRepo: userRepo}
}
```

---

## GORM Integration

### Connection Setup

```go
// internal/database/database.go
DB, err = gorm.Open(mysql.Open(cfg.Database.DSN), &gorm.Config{
    Logger: gormLogger,
    DisableForeignKeyConstraintWhenMigrating: true,
})

// Connection pool configuration
sqlDB.SetMaxOpenConns(25)
sqlDB.SetMaxIdleConns(5)
sqlDB.SetConnMaxLifetime(5 * time.Minute)
```

### Migration

```go
// AutoMigrate creates tables, indexes, foreign keys
DB.AutoMigrate(
    &domain.User{}, // Parent table - migrate first
    &domain.Post{}, // Child table - migrate after parent
)
```

### Usage in Repository

```go
// Repository uses GORM
type userRepository struct {
    db *gorm.DB
}

func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}

func (r *userRepository) GetByID(id uint) (*domain.User, error) {
    var user domain.User
    err := r.db.First(&user, id).Error
    return &user, err
}
```

---

## Application Bootstrap Flow

```mermaid
sequenceDiagram
    participant Main as main.go
    participant Config as Config
    participant DB as Database
    participant Repo as Repository
    participant Usecase as Usecase
    participant Handler as Handler
    participant Router as Router
    participant Server as HTTP Server
    
    Main->>Config: Load configuration
    Main->>DB: Connect to MySQL
    Main->>DB: Run migrations
    Main->>Repo: Create repositories
    Main->>Usecase: Create usecases (inject repos)
    Main->>Handler: Create handlers (inject usecases)
    Main->>Router: Setup routes (inject handlers)
    Main->>Server: Start HTTP server
    Server->>Router: Handle requests
```

---

## Key Architectural Decisions

### 1. Tại Sao Chọn Clean Architecture?

**Lý do:**
- **Separation of Concerns**: Mỗi layer có trách nhiệm rõ ràng
- **Testability**: Dễ dàng test business logic với mock repositories
- **Maintainability**: Thay đổi một layer không ảnh hưởng layers khác
- **Flexibility**: Có thể thay đổi database hoặc HTTP framework

### 2. Tại Sao Domain Layer Định Nghĩa Interfaces?

**Lý do:**
- **Dependency Inversion**: Inner layer (Domain) không phụ thuộc outer layer (Repository)
- **Abstraction**: Business logic chỉ cần biết về interface, không cần biết implementation
- **Testability**: Dễ dàng mock interfaces để test

### 3. Tại Sao Sử Dụng GORM?

**Lý do:**
- **Developer Experience**: Auto migration, relationships, preload
- **Type Safety**: Struct-based queries
- **Performance**: Connection pooling tự động
- **Raw SQL Support**: Vẫn có thể dùng raw SQL khi cần

---

## Common Misconceptions

### 1. "Clean Architecture là quá phức tạp cho project nhỏ"

**Thực tế:** Clean Architecture có thể được áp dụng cho project nhỏ. Nó giúp code dễ maintain và test hơn.

### 2. "Domain layer không thể có GORM tags"

**Thực tế:** Trong project này, domain entities có GORM tags vì chúng được sử dụng trực tiếp bởi GORM. Tuy nhiên, domain layer vẫn không phụ thuộc vào GORM package.

### 3. "Repository pattern là không cần thiết với GORM"

**Thực tế:** Repository pattern vẫn có giá trị vì nó abstract database operations khỏi business logic, giúp code dễ test và maintain.

---

## References

- [Clean Architecture by Robert C. Martin](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [GORM Documentation](https://gorm.io/docs/)
- [Go Project Layout](https://github.com/golang-standards/project-layout)

---

**Next:** [02. Dataflow](02-dataflow.md) - Luồng dữ liệu từ request đến response
