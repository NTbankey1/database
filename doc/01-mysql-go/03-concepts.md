# 03. Concepts - MySQL Go

## Overview

Tài liệu này giải thích chi tiết các concepts và patterns được sử dụng trong dự án MySQL Go, bao gồm Clean Architecture, Repository Pattern, GORM features, và các concepts database quan trọng.

## Mục Đích

- Hiểu sâu về Clean Architecture
- Hiểu Repository Pattern và Dependency Injection
- Hiểu các tính năng của GORM
- Hiểu database concepts (transactions, indexes, relationships)

---

## 1. Clean Architecture

### Khái Niệm

Clean Architecture (còn gọi là Hexagonal Architecture hoặc Ports and Adapters) là một kiến trúc phần mềm được thiết kế để tách biệt business logic khỏi infrastructure và frameworks.

### Core Principles

#### 1. Dependency Rule

> Dependencies chỉ được hướng vào trong (inward). Outer layers phụ thuộc vào inner layers, nhưng inner layers KHÔNG phụ thuộc vào outer layers.

```mermaid
graph TB
    Outer[Outer Layers<br/>Infrastructure] --> Inner[Inner Layers<br/>Business Logic]
    
    style Outer fill:#ffcccc
    style Inner fill:#ccffcc
```

#### 2. Separation of Concerns

Mỗi layer có một trách nhiệm cụ thể:

- **Domain Layer**: Business entities và interfaces
- **Usecase Layer**: Business logic và rules
- **Repository Layer**: Data access
- **Handler Layer**: HTTP interface

#### 3. Independence

Business logic độc lập với:
- Database (MySQL, PostgreSQL, MongoDB)
- Web framework (Gin, Echo, Fiber)
- External services

### Benefits

1. **Testability**: Dễ dàng test business logic với mock repositories
2. **Maintainability**: Thay đổi một layer không ảnh hưởng layers khác
3. **Flexibility**: Có thể thay đổi database hoặc framework
4. **Clarity**: Code organization rõ ràng, dễ hiểu

---

## 2. Repository Pattern

### Khái Niệm

Repository Pattern là một design pattern cung cấp một abstraction layer giữa business logic và data access layer.

### Implementation trong Project

```go
// Domain layer - Interface definition
type UserRepository interface {
    Create(user *User) error
    GetByID(id uint) (*User, error)
    GetByEmail(email string) (*User, error)
    // ... other methods
}

// Repository layer - Implementation
type userRepository struct {
    db *gorm.DB
}

func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}
```

### Benefits

1. **Abstraction**: Business logic không cần biết về database implementation
2. **Testability**: Dễ dàng mock repository interface
3. **Flexibility**: Có thể thay đổi database implementation
4. **Single Responsibility**: Repository chỉ chịu trách nhiệm về data access

### Dependency Inversion

```mermaid
classDiagram
    class UserRepository {
        <<interface>>
        Create(user *User) error
        GetByID(id uint) (*User, error)
    }
    
    class userRepository {
        -db *gorm.DB
        +Create(user *User) error
        +GetByID(id uint) (*User, error)
    }
    
    class userUsecase {
        -userRepo UserRepository
        +CreateUser(...) (*User, error)
    }
    
    UserRepository <|.. userRepository : implements
    userUsecase --> UserRepository : depends on interface
```

**Key Point**: Usecase phụ thuộc vào interface (abstraction), không phụ thuộc vào implementation (concrete type).

---

## 3. Dependency Injection

### Khái Niệm

Dependency Injection là một pattern trong đó dependencies được inject vào một object thay vì object tự tạo dependencies.

### Implementation

```go
// Constructor receives dependencies
func NewUserUsecase(userRepo domain.UserRepository) UserUsecase {
    return &userUsecase{userRepo: userRepo}
}

// Usage in main.go
userRepo := repository.NewUserRepository(db)
userUsecase := usecase.NewUserUsecase(userRepo) // Dependency injected
userHandler := handler.NewUserHandler(userUsecase) // Dependency injected
```

### Benefits

1. **Testability**: Dễ dàng inject mock dependencies
2. **Flexibility**: Có thể thay đổi implementations
3. **Explicit Dependencies**: Dependencies rõ ràng trong constructor
4. **Loose Coupling**: Objects không tightly coupled với dependencies

---

## 4. GORM Features

### 4.1 Auto Migration

GORM có thể tự động tạo tables, columns, indexes dựa trên struct definitions.

```go
// AutoMigrate creates tables, indexes, foreign keys
DB.AutoMigrate(
    &domain.User{}, // Parent table - migrate first
    &domain.Post{}, // Child table - migrate after parent
)
```

**What AutoMigrate Does:**
- Creates tables if they don't exist
- Creates missing columns
- Creates indexes
- Creates foreign keys
- **Does NOT** delete unused columns (protects data)

**Migration Order Matters:**
- Parent tables (User) must be migrated before child tables (Post)
- This ensures foreign key constraints can be created

### 4.2 Relationships

#### One-to-Many Relationship

```go
// User has many Posts
type User struct {
    ID    uint
    Posts []Post `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE"`
}

// Post belongs to User
type Post struct {
    ID       uint
    AuthorID uint
    Author   User `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE"`
}
```

**Foreign Key Constraint:**
- `OnDelete:CASCADE`: Khi xóa User, tất cả Posts của User đó sẽ tự động bị xóa
- Đảm bảo data integrity, không có orphan records

#### Preload - Avoiding N+1 Problem

**❌ Bad (N+1 queries):**
```go
posts, _ := postRepo.GetAll(0, 10)
for _, post := range posts {
    author, _ := userRepo.GetByID(post.AuthorID) // N queries
}
// Total: 1 + N queries
```

**✅ Good (2 queries với Preload):**
```go
posts, err := r.db.Preload("Author").Find(&posts).Error
// GORM executes:
// Query 1: SELECT * FROM posts
// Query 2: SELECT * FROM users WHERE id IN (1, 2, 3, ...)
// Total: 2 queries
```

**Preload với Select:**
```go
db.Preload("Author", func(db *gorm.DB) *gorm.DB {
    return db.Select("id, username, first_name, last_name")
}).Find(&posts)
// Chỉ load các fields cần thiết của Author
```

### 4.3 Indexes

Indexes giúp MySQL tìm kiếm dữ liệu nhanh hơn.

```go
type User struct {
    Email     string `gorm:"uniqueIndex:idx_user_email"`
    Username  string `gorm:"uniqueIndex:idx_user_username"`
    IsActive  bool   `gorm:"index:idx_user_is_active"`
    CreatedAt time.Time `gorm:"index:idx_user_created_at"`
}
```

**Types of Indexes:**

1. **Single Field Index**: Index trên một field
   ```go
   IsActive bool `gorm:"index:idx_user_is_active"`
   ```

2. **Unique Index**: Đảm bảo giá trị duy nhất
   ```go
   Email string `gorm:"uniqueIndex:idx_user_email"`
   ```

3. **Composite Index**: Index trên nhiều fields
   ```go
   type Post struct {
       AuthorID  uint `gorm:"index:idx_post_author_published"`
       Published bool `gorm:"index:idx_post_author_published"`
   }
   ```

**When to Use Indexes:**
- Fields thường được filter (`WHERE`)
- Fields thường được sắp xếp (`ORDER BY`)
- Foreign keys (để tăng tốc JOIN)
- Fields được sử dụng trong WHERE và ORDER BY cùng lúc (composite index)

**Trade-offs:**
- Indexes tăng tốc SELECT queries
- Indexes làm chậm INSERT/UPDATE (phải update index)
- Không nên tạo quá nhiều indexes

### 4.4 Raw SQL Queries

Khi queries quá phức tạp cho GORM, có thể sử dụng raw SQL:

```go
// GROUP BY với COUNT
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
```

**When to Use Raw SQL:**
- Complex aggregations (GROUP BY, HAVING)
- Complex JOINs
- Window functions
- Performance-critical queries

**Benefits:**
- Full control over SQL
- Can optimize queries manually
- Can use database-specific features

**Drawbacks:**
- Less type-safe
- Harder to maintain
- Database-specific (less portable)

### 4.5 Transactions

Transactions đảm bảo tính toàn vẹn dữ liệu: tất cả operations thành công hoặc tất cả fail.

```go
err := db.Transaction(func(tx *gorm.DB) error {
    // All operations use tx instead of db
    if err := tx.Create(&user).Error; err != nil {
        return err // Auto rollback
    }
    if err := tx.Create(&post).Error; err != nil {
        return err // Auto rollback
    }
    return nil // Auto commit
})
```

**ACID Properties:**

1. **Atomicity**: Tất cả operations thành công hoặc tất cả fail
2. **Consistency**: Database luôn ở trạng thái consistent
3. **Isolation**: Transactions không ảnh hưởng lẫn nhau
4. **Durability**: Committed changes được lưu vĩnh viễn

**Use Cases:**
- Transfer money giữa accounts
- Create order với multiple items
- Update related records atomically

---

## 5. Connection Pooling

### Khái Niệm

Connection pooling là kỹ thuật reuse database connections thay vì tạo mới mỗi request.

### Configuration

```go
sqlDB, _ := DB.DB()

// MaxOpenConns: Maximum number of open connections
sqlDB.SetMaxOpenConns(25)

// MaxIdleConns: Maximum number of idle connections
sqlDB.SetMaxIdleConns(5)

// ConnMaxLifetime: Maximum lifetime of a connection
sqlDB.SetConnMaxLifetime(5 * time.Minute)
```

### How It Works

```mermaid
graph LR
    Request[Request Arrives] --> Pool[Connection Pool]
    Pool -->|Available| Reuse[Reuse Connection]
    Pool -->|Not Available| Create[Create New]
    Reuse --> Execute[Execute Query]
    Create --> Execute
    Execute --> Return[Return to Pool]
    Return --> Pool
```

**Benefits:**
- Giảm overhead của việc tạo connections
- Tăng performance
- Kiểm soát số lượng connections

**Configuration Guidelines:**
- `MaxOpenConns`: Thường là 2-3x số CPU cores
- `MaxIdleConns`: Thường là MaxOpenConns / 2
- `ConnMaxLifetime`: 5-10 minutes để tránh stale connections

---

## 6. Error Handling

### Error Propagation

Errors được propagate từ layer này sang layer khác:

```go
// Repository layer
func (r *userRepository) GetByID(id uint) (*domain.User, error) {
    var user domain.User
    err := r.db.First(&user, id).Error
    if err != nil {
        return nil, err // Propagate error
    }
    return &user, nil
}

// Usecase layer
func (u *userUsecase) GetUserByID(id uint) (*domain.User, error) {
    if id == 0 {
        return nil, errors.New("invalid user ID") // Business error
    }
    return u.userRepo.GetByID(id) // Propagate repository error
}

// Handler layer
func (h *UserHandler) GetUserByID(c *gin.Context) {
    user, err := h.userUsecase.GetUserByID(id)
    if err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"data": user})
}
```

### Error Types

1. **Validation Errors**: HTTP 400 Bad Request
2. **Not Found Errors**: HTTP 404 Not Found
3. **Database Errors**: HTTP 500 Internal Server Error
4. **Business Logic Errors**: HTTP 400 Bad Request

---

## 7. Pagination

Pagination giúp giảm lượng dữ liệu trả về và tăng performance.

```go
func (r *userRepository) GetAll(offset, limit int) ([]domain.User, error) {
    var users []domain.User
    err := r.db.Offset(offset).Limit(limit).Order("created_at DESC").Find(&users).Error
    return users, err
}

// Usage
page := 1
limit := 10
offset := (page - 1) * limit
users, _ := userRepo.GetAll(offset, limit)
```

**Benefits:**
- Giảm memory usage
- Tăng response time
- Better user experience

---

## 8. Aggregate Functions

### COUNT

```go
func (r *userRepository) Count() (int64, error) {
    var count int64
    err := r.db.Model(&domain.User{}).Count(&count).Error
    return count, err
}
```

### GROUP BY với Raw SQL

```go
var results []domain.PostCountByAuthor
err := r.db.Raw(`
    SELECT 
        author_id,
        COUNT(*) as post_count
    FROM posts
    GROUP BY author_id
    ORDER BY post_count DESC
`).Scan(&results).Error
```

### HAVING Clause

```go
var results []domain.UserWithPostCount
err := r.db.Raw(`
    SELECT 
        u.*,
        COUNT(p.id) as post_count
    FROM users u
    INNER JOIN posts p ON u.id = p.author_id
    WHERE u.is_active = ?
    GROUP BY u.id
    HAVING COUNT(p.id) >= ?
    ORDER BY post_count DESC
`, true, minPosts).Scan(&results).Error
```

**HAVING vs WHERE:**
- `WHERE`: Filter rows trước khi GROUP BY
- `HAVING`: Filter groups sau khi GROUP BY

---

## Common Misconceptions

### 1. "Clean Architecture là quá phức tạp"

**Thực tế:** Clean Architecture có thể được áp dụng cho project nhỏ. Nó giúp code dễ maintain và test hơn.

### 2. "Repository Pattern không cần thiết với GORM"

**Thực tế:** Repository Pattern vẫn có giá trị vì nó abstract database operations khỏi business logic.

### 3. "GORM Preload luôn tốt hơn separate queries"

**Thực tế:** Preload tốt khi cần load related data. Nhưng nếu không cần, separate queries có thể tốt hơn.

---

## Key Takeaways

1. **Clean Architecture** tách biệt business logic khỏi infrastructure
2. **Repository Pattern** abstract database operations
3. **Dependency Injection** giúp code dễ test và maintain
4. **GORM Preload** tránh N+1 problem
5. **Indexes** tăng tốc queries nhưng làm chậm writes
6. **Transactions** đảm bảo data integrity
7. **Connection Pooling** tối ưu performance

---

## References

- [Clean Architecture by Robert C. Martin](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [GORM Documentation](https://gorm.io/docs/)
- [Repository Pattern](https://martinfowler.com/eaaCatalog/repository.html)
- [Dependency Injection](https://martinfowler.com/articles/injection.html)

---

**Next:** [12. Best Practices](12-best-practices.md) - Best practices và patterns
