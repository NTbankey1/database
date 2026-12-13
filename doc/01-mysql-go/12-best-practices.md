# 12. Best Practices - MySQL Go Project

## 📋 Overview

Tài liệu này tổng hợp best practices cho MySQL Go project, bao gồm architecture, code organization, error handling, và performance.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu best practices cho Clean Architecture
- ✅ Biết cách organize code
- ✅ Hiểu error handling patterns
- ✅ Biết performance best practices

## 📚 Prerequisites

- Đã đọc tất cả documents trước
- Experience với Go và databases

## 🏗️ Architecture Best Practices

### 1. Follow Dependency Rule

**✅ Good**:
```go
// Usecase depends on interface
type userUsecase struct {
    userRepo domain.UserRepository  // Interface
}
```

**❌ Bad**:
```go
// Usecase depends on implementation
type userUsecase struct {
    userRepo *repository.UserRepository  // Concrete type
}
```

### 2. Single Responsibility

Mỗi layer chỉ có một responsibility:

- **Handler**: HTTP request/response
- **Usecase**: Business logic
- **Repository**: Data access
- **Domain**: Business entities

## 📝 Code Organization

### 1. Consistent Naming

- **Interfaces**: `UserRepository`, `UserUsecase`
- **Implementations**: `userRepository`, `userUsecase`
- **Handlers**: `UserHandler`
- **Entities**: `User`, `Post`

### 2. File Structure

```
internal/
├── domain/
│   ├── user.go          # User entity và interface
│   └── post.go          # Post entity và interface
├── repository/
│   ├── user_repository.go
│   └── user_repository_test.go
├── usecase/
│   ├── user_usecase.go
│   └── user_usecase_test.go
└── handler/
    └── user_handler.go
```

## ⚠️ Error Handling

### 1. Consistent Error Messages

```go
// Domain errors
var (
    ErrUserNotFound = errors.New("user not found")
    ErrEmailExists  = errors.New("email already exists")
)
```

### 2. Error Wrapping

```go
if err != nil {
    return fmt.Errorf("failed to create user: %w", err)
}
```

### 3. Log Errors

```go
if err != nil {
    logrus.WithError(err).
        WithField("user_id", userID).
        Error("Failed to get user")
    return nil, err
}
```

## 🚀 Performance Best Practices

### 1. Use Indexes

```go
Email string `gorm:"uniqueIndex:idx_user_email"`
```

### 2. Avoid N+1

```go
// Use Preload
db.Preload("Author").Find(&posts)
```

### 3. Pagination

```go
db.Offset(offset).Limit(limit).Find(&users)
```

### 4. Connection Pooling

```go
sqlDB.SetMaxOpenConns(25)
sqlDB.SetMaxIdleConns(5)
```

## 🔒 Security Best Practices

### 1. Parameterized Queries

GORM tự động sử dụng parameterized queries.

### 2. Input Validation

```go
type CreateUserRequest struct {
    Email string `json:"email" binding:"required,email"`
}
```

### 3. Password Hashing

```go
password, _ := bcrypt.GenerateFromPassword([]byte(plainPassword), bcrypt.DefaultCost)
```

## 🧪 Testing Best Practices

### 1. Test Coverage

- Aim for 80%+ coverage
- Test critical paths
- Test error cases

### 2. Use Mocks

```go
mockRepo := new(MockUserRepository)
usecase := NewUserUsecase(mockRepo)
```

### 3. Integration Tests

Test với real database trong test environment.

## 📊 Monitoring Best Practices

### 1. Health Checks

```go
router.GET("/health", healthCheck)
```

### 2. Logging

```go
logrus.WithFields(logrus.Fields{
    "user_id": userID,
    "action":  "create_user",
}).Info("User created")
```

### 3. Metrics

Monitor key metrics:
- Response time
- Error rate
- Database query time
- Connection pool usage

## 🔗 Related Documents

- Tất cả documents trước đều có best practices
- [01. Architecture](01-architecture.md) - Architecture patterns
- [05. Performance](05-performance.md) - Performance optimization
- [07. Security](07-security.md) - Security practices

## 📚 References

- [Go Best Practices](https://golang.org/doc/effective_go)
- [GORM Best Practices](https://gorm.io/docs/best_practices.html)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)










