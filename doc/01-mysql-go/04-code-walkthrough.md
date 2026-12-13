# 04. Code Walkthrough - MySQL Go Project

## 📋 Overview

Tài liệu này phân tích chi tiết từng file code quan trọng trong MySQL Go project, giải thích từng dòng code và design decisions.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu cách code được tổ chức
- ✅ Hiểu từng component và responsibility
- ✅ Hiểu design decisions và rationale
- ✅ Có thể apply patterns vào projects khác

## 📚 Prerequisites

- Đã đọc [01. Architecture](01-architecture.md)
- Đã đọc [02. Dataflow](02-dataflow.md)
- Đã đọc [03. Concepts](03-concepts.md)
- Kiến thức về Go

## 📁 File-by-File Analysis

### 1. main.go - Application Entry Point

**Location**: `cmd/api/main.go`

**Purpose**: Bootstrap application, initialize dependencies, start server

#### Code Analysis

```go
package main

import (
    "context"
    "net/http"
    "os"
    "os/signal"
    "syscall"
    "time"
    
    "mysql-go-project/internal/config"
    "mysql-go-project/internal/database"
    "mysql-go-project/internal/repository"
    "mysql-go-project/internal/router"
    "mysql-go-project/internal/usecase"
    
    "github.com/gin-gonic/gin"
    "github.com/sirupsen/logrus"
)
```

**Key Points**:
- Entry point của application
- Imports tất cả dependencies theo Clean Architecture layers
- Uses logrus cho structured logging

#### Configuration Loading

```go
func main() {
    // Load configuration
    cfg, err := config.Load()
    if err != nil {
        logrus.Fatalf("Failed to load configuration: %v", err)
    }
```

**Design Decision**: Load config đầu tiên để có thể configure logging và database connection.

#### Logger Setup

```go
    // Setup logger
    config.SetupLogger(cfg.Logging.Level)
    
    logrus.Info("Starting MySQL Go Learning Project...")
```

**Design Decision**: Setup logger sớm để có thể log errors trong quá trình initialization.

#### Database Connection

```go
    // Connect to database
    db, err := database.Connect(cfg)
    if err != nil {
        logrus.Fatalf("Failed to connect to database: %v", err)
    }
    defer database.Close()
```

**Design Decision**: 
- Defer Close() để đảm bảo connection được close khi app shutdown
- Fatal error nếu không connect được database (app không thể chạy without DB)

#### Database Migration

```go
    // Run migrations
    if err := database.Migrate(); err != nil {
        logrus.Fatalf("Failed to run migrations: %v", err)
    }
    logrus.Info("Database migrations completed")
```

**Design Decision**: Run migrations tại startup để đảm bảo schema luôn up-to-date.

#### Dependency Injection

```go
    // Initialize repositories
    userRepo := repository.NewUserRepository(db)
    postRepo := repository.NewPostRepository(db)
    
    // Initialize usecases
    userUsecase := usecase.NewUserUsecase(userRepo)
    postUsecase := usecase.NewPostUsecase(postRepo, userRepo)
```

**Design Decision**: 
- Dependency injection qua constructors
- Thứ tự initialization: Repository → Usecase → Handler
- PostUsecase cần cả PostRepository và UserRepository (để verify author exists)

#### Router Setup

```go
    // Setup router
    gin.SetMode(cfg.Server.GinMode)
    r := router.SetupRouter(userUsecase, postUsecase)
```

**Design Decision**: Router chỉ nhận Usecase, không nhận Repository (dependency rule - outer layers không biết về inner layers).

#### HTTP Server

```go
    // Create HTTP server
    srv := &http.Server{
        Addr:    ":" + cfg.Server.Port,
        Handler: r,
    }
    
    // Start server in a goroutine
    go func() {
        logrus.Infof("Server is running on http://localhost:%s", cfg.Server.Port)
        if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
            logrus.Fatalf("Failed to start server: %v", err)
        }
    }()
```

**Design Decision**: 
- Start server trong goroutine để không block main thread
- Check `http.ErrServerClosed` để không log error khi graceful shutdown

#### Graceful Shutdown

```go
    // Wait for interrupt signal to gracefully shutdown the server
    quit := make(chan os.Signal, 1)
    signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
    <-quit
    
    logrus.Info("Shutting down server...")
    
    // Graceful shutdown with timeout
    ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
    defer cancel()
    
    if err := srv.Shutdown(ctx); err != nil {
        logrus.Fatalf("Server forced to shutdown: %v", err)
    }
    
    logrus.Info("Server exited")
}
```

**Design Decision**: 
- Graceful shutdown để đảm bảo requests đang xử lý được complete
- Timeout 5 seconds để tránh hang indefinitely
- Signal handling cho SIGINT (Ctrl+C) và SIGTERM

### 2. database.go - Database Connection

**Location**: `internal/database/database.go`

**Purpose**: Manage database connection và migrations

#### Connection Setup

```go
package database

import (
    "fmt"
    "time"
    
    "mysql-go-project/internal/config"
    "mysql-go-project/internal/domain"
    
    "gorm.io/driver/mysql"
    "gorm.io/gorm"
    "gorm.io/gorm/logger"
)

var DB *gorm.DB
```

**Design Decision**: Global DB variable để có thể access từ Migrate() function.

#### Connect Function

```go
func Connect(cfg *config.Config) (*gorm.DB, error) {
    var err error
    
    // Configure GORM logger based on environment
    var gormLogger logger.Interface
    if cfg.Server.GinMode == "debug" {
        gormLogger = logger.Default.LogMode(logger.Info)
    } else {
        gormLogger = logger.Default.LogMode(logger.Silent)
    }
```

**Design Decision**: 
- Enable GORM logging trong debug mode để debug queries
- Disable trong production để improve performance

#### GORM Configuration

```go
    // Open connection with GORM
    DB, err = gorm.Open(mysql.Open(cfg.Database.DSN), &gorm.Config{
        Logger: gormLogger,
        DisableForeignKeyConstraintWhenMigrating: true,
    })
```

**Design Decision**: 
- Disable foreign key checks during migration để tránh issues với migration order
- Chỉ dùng trong development, production nên enable để ensure data integrity

#### Connection Pool Configuration

```go
    // Get underlying sql.DB to configure connection pool
    sqlDB, err := DB.DB()
    if err != nil {
        return nil, fmt.Errorf("failed to get database instance: %w", err)
    }
    
    // Set connection pool settings
    sqlDB.SetMaxOpenConns(25)
    sqlDB.SetMaxIdleConns(5)
    sqlDB.SetConnMaxLifetime(5 * time.Minute)
```

**Design Decision**: 
- Configure connection pool để optimize performance
- MaxOpenConns: 25 (adjust based on load)
- MaxIdleConns: 5 (keep some connections ready)
- ConnMaxLifetime: 5 minutes (prevent stale connections)

#### Connection Test

```go
    // Test the connection
    if err := sqlDB.Ping(); err != nil {
        return nil, fmt.Errorf("failed to ping database: %w", err)
    }
    
    return DB, nil
}
```

**Design Decision**: Ping database để verify connection works.

#### Migrate Function

```go
func Migrate() error {
    if DB == nil {
        return fmt.Errorf("database connection not initialized")
    }
    
    return DB.AutoMigrate(
        &domain.User{}, // Parent table - migrate first
        &domain.Post{}, // Child table - migrate after parent
    )
}
```

**Design Decision**: 
- Migrate parent tables trước để foreign keys được tạo đúng
- AutoMigrate không xóa columns để protect data

### 3. user.go - Domain Entity

**Location**: `internal/domain/user.go`

**Purpose**: Define User entity và UserRepository interface

#### Domain Entity

```go
package domain

import (
    "time"
)

// User represents a user in the system
// Domain entity - pure business logic, no database concerns
type User struct {
    ID        uint      `gorm:"primaryKey;autoIncrement" json:"id"`
    Email     string    `gorm:"uniqueIndex:idx_user_email;type:varchar(255);not null" json:"email"`
    Username  string    `gorm:"uniqueIndex:idx_user_username;type:varchar(100);not null" json:"username"`
    FirstName string    `gorm:"type:varchar(100);not null" json:"first_name"`
    LastName  string    `gorm:"type:varchar(100);not null" json:"last_name"`
    Password  string    `gorm:"type:varchar(255);not null" json:"-"` // Hidden from JSON
    IsActive  bool      `gorm:"default:true;index:idx_user_is_active" json:"is_active"`
    CreatedAt time.Time `gorm:"index:idx_user_created_at" json:"created_at"`
    UpdatedAt time.Time `json:"updated_at"`
    
    // Relationships
    Posts []Post `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE" json:"posts,omitempty"`
}
```

**Key Points**:
- GORM tags define database schema
- JSON tags control serialization
- `json:"-"` hides password từ JSON response (security)
- `json:"posts,omitempty"` only includes posts if not empty
- Indexes trên email, username, is_active, created_at để optimize queries

**Design Decisions**:
- Indexes trên frequently queried columns
- One-to-Many relationship với Posts
- CASCADE delete: xóa user sẽ xóa posts (data integrity)

#### Table Name

```go
// TableName specifies the table name for GORM
func (User) TableName() string {
    return "users"
}
```

**Design Decision**: Explicit table name để avoid naming conflicts.

#### Repository Interface

```go
// UserRepository defines the interface for user data operations
// This is part of the repository pattern - abstraction layer
type UserRepository interface {
    Create(user *User) error
    GetByID(id uint) (*User, error)
    GetByEmail(email string) (*User, error)
    GetByUsername(username string) (*User, error)
    GetAll(offset, limit int) ([]User, error)
    Update(user *User) error
    Delete(id uint) error
    Count() (int64, error)
    CountActive() (int64, error)
    GetWithPosts(userID uint) (*User, error)
    GetUsersWithPostCount() ([]UserWithPostCount, error)
    GetActiveUsersWithMinPosts(minPosts int) ([]UserWithPostCount, error)
}
```

**Design Decision**: 
- Interface trong domain layer (dependency inversion)
- Usecase depends on interface, not implementation
- Easy to mock cho testing

### 4. user_repository.go - Repository Implementation

**Location**: `internal/repository/user_repository.go`

**Purpose**: Implement UserRepository interface với GORM

#### Repository Struct

```go
package repository

import (
    "mysql-go-project/internal/domain"
    "gorm.io/gorm"
)

type userRepository struct {
    db *gorm.DB
}

func NewUserRepository(db *gorm.DB) domain.UserRepository {
    return &userRepository{db: db}
}
```

**Design Decision**: 
- Private struct, public constructor
- Returns interface, not concrete type
- Dependency injection qua constructor

#### Create Method

```go
func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}
```

**Simple CRUD operation**: GORM handles SQL generation automatically.

#### GetByEmail Method

```go
func (r *userRepository) GetByEmail(email string) (*domain.User, error) {
    var user domain.User
    err := r.db.Where("email = ?", email).First(&user).Error
    if err != nil {
        return nil, err
    }
    return &user, nil
}
```

**Design Decision**: 
- Uses index `idx_user_email` automatically (GORM detects WHERE clause)
- Returns error nếu không tìm thấy (GORM returns `gorm.ErrRecordNotFound`)

#### GetWithPosts Method (Avoiding N+1)

```go
func (r *userRepository) GetWithPosts(userID uint) (*domain.User, error) {
    var user domain.User
    err := r.db.Preload("Posts", func(db *gorm.DB) *gorm.DB {
        return db.Order("created_at DESC")
    }).First(&user, userID).Error
    if err != nil {
        return nil, err
    }
    return &user, nil
}
```

**Design Decision**: 
- Preload tránh N+1 problem
- Custom Preload để order posts
- Loads user và posts trong efficient queries (2 queries instead of N+1)

#### GetUsersWithPostCount Method (Raw SQL)

```go
func (r *userRepository) GetUsersWithPostCount() ([]domain.UserWithPostCount, error) {
    var results []domain.UserWithPostCount
    
    err := r.db.Raw(`
        SELECT 
            u.*,
            COUNT(p.id) as post_count
        FROM users u
        LEFT JOIN posts p ON u.id = p.author_id
        GROUP BY u.id
        ORDER BY post_count DESC
    `).Scan(&results).Error
    
    return results, err
}
```

**Design Decision**: 
- Raw SQL cho complex aggregation
- LEFT JOIN để include users không có posts
- GROUP BY để aggregate post count

### 5. user_usecase.go - Business Logic

**Location**: `internal/usecase/user_usecase.go`

**Purpose**: Implement business logic và validation

#### Usecase Struct

```go
package usecase

import (
    "errors"
    "mysql-go-project/internal/domain"
)

type userUsecase struct {
    userRepo domain.UserRepository
}

func NewUserUsecase(userRepo domain.UserRepository) UserUsecase {
    return &userUsecase{userRepo: userRepo}
}
```

**Design Decision**: 
- Depends on interface, not implementation
- Easy to test với mock repository

#### CreateUser Method

```go
func (u *userUsecase) CreateUser(email, username, firstName, lastName, password string) (*domain.User, error) {
    // Business logic validation
    if email == "" {
        return nil, errors.New("email is required")
    }
    if username == "" {
        return nil, errors.New("username is required")
    }
    // ... more validations
```

**Design Decision**: 
- Business validation trong usecase layer (not in handler)
- Returns domain errors, not HTTP errors

#### Uniqueness Check

```go
    // Check if email already exists
    existingUser, _ := u.userRepo.GetByEmail(email)
    if existingUser != nil {
        return nil, errors.New("email already exists")
    }
    
    // Check if username already exists
    existingUser, _ = u.userRepo.GetByUsername(username)
    if existingUser != nil {
        return nil, errors.New("username already exists")
    }
```

**Design Decision**: 
- Check uniqueness trước khi create (business rule)
- Email và username phải unique

#### Create Domain Object

```go
    // Create user
    user := &domain.User{
        Email:     email,
        Username:  username,
        FirstName: firstName,
        LastName:  lastName,
        Password:  password, // In production, hash the password
        IsActive:  true,
    }
    
    if err := u.userRepo.Create(user); err != nil {
        return nil, err
    }
    
    return user, nil
}
```

**Design Decision**: 
- Create domain object
- Call repository để persist
- Return created user

### 6. user_handler.go - HTTP Handler

**Location**: `internal/handler/user_handler.go`

**Purpose**: Handle HTTP requests và responses

#### Handler Struct

```go
package handler

import (
    "net/http"
    "strconv"
    "mysql-go-project/internal/usecase"
    "github.com/gin-gonic/gin"
    "github.com/sirupsen/logrus"
)

type UserHandler struct {
    userUsecase usecase.UserUsecase
}

func NewUserHandler(userUsecase usecase.UserUsecase) *UserHandler {
    return &UserHandler{userUsecase: userUsecase}
}
```

**Design Decision**: 
- Depends on Usecase, not Repository (follows dependency rule)
- Handler chỉ biết về Usecase layer

#### Request Structs

```go
type CreateUserRequest struct {
    Email     string `json:"email" binding:"required"`
    Username  string `json:"username" binding:"required"`
    FirstName string `json:"first_name" binding:"required"`
    LastName  string `json:"last_name" binding:"required"`
    Password  string `json:"password" binding:"required"`
}
```

**Design Decision**: 
- Separate request struct cho HTTP layer
- Gin binding tags cho validation

#### CreateUser Handler

```go
func (h *UserHandler) CreateUser(c *gin.Context) {
    var req CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
```

**Design Decision**: 
- Bind JSON to struct
- Return 400 Bad Request nếu binding fails

#### Call Usecase

```go
    user, err := h.userUsecase.CreateUser(
        req.Email,
        req.Username,
        req.FirstName,
        req.LastName,
        req.Password,
    )
    
    if err != nil {
        logrus.WithError(err).Error("Failed to create user")
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    
    c.JSON(http.StatusCreated, gin.H{
        "message": "User created successfully",
        "data":    user,
    })
}
```

**Design Decision**: 
- Call usecase
- Log errors
- Map errors to HTTP status codes
- Return consistent JSON response format

## 🔍 Key Takeaways

1. **main.go**: Bootstrap application, dependency injection, graceful shutdown
2. **database.go**: Connection management, connection pooling, migrations
3. **domain/user.go**: Domain entities và repository interfaces
4. **repository/user_repository.go**: Data access implementation với GORM
5. **usecase/user_usecase.go**: Business logic và validation
6. **handler/user_handler.go**: HTTP request/response handling

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Kiến trúc tổng quan
- [02. Dataflow](02-dataflow.md) - Luồng dữ liệu
- [03. Concepts](03-concepts.md) - Concepts chi tiết
- [12. Best Practices](12-best-practices.md) - Best practices

## 📚 References

- [Go Best Practices](https://golang.org/doc/effective_go)
- [GORM Documentation](https://gorm.io/docs/)
- [Gin Framework](https://gin-gonic.com/docs/)










