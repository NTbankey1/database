# 08. Testing - MySQL Go Project

## 📋 Overview

Tài liệu này cung cấp testing strategies cho MySQL Go project, bao gồm unit tests, integration tests, và test examples.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu testing strategies
- ✅ Biết cách viết unit tests
- ✅ Biết cách viết integration tests
- ✅ Hiểu mocking strategies
- ✅ Biết cách test với database

## 📚 Prerequisites

- Đã đọc các documents trước
- Kiến thức về Go testing
- Hiểu về mocking

## 🧪 Testing Strategy

### Test Pyramid

```
        /\
       /  \      E2E Tests (Few)
      /____\
     /      \    Integration Tests (Some)
    /________\
   /          \   Unit Tests (Many)
  /____________\
```

### Test Types

1. **Unit Tests**: Test individual functions với mocks
2. **Integration Tests**: Test với real database
3. **E2E Tests**: Test full request flow

## 🔬 Unit Testing

### Testing Usecase với Mock Repository

```go
// usecase/user_usecase_test.go
package usecase

import (
    "errors"
    "mysql-go-project/internal/domain"
    "testing"
    
    "github.com/stretchr/testify/assert"
    "github.com/stretchr/testify/mock"
)

// MockUserRepository is a mock implementation
type MockUserRepository struct {
    mock.Mock
}

func (m *MockUserRepository) Create(user *domain.User) error {
    args := m.Called(user)
    return args.Error(0)
}

func (m *MockUserRepository) GetByID(id uint) (*domain.User, error) {
    args := m.Called(id)
    if args.Get(0) == nil {
        return nil, args.Error(1)
    }
    return args.Get(0).(*domain.User), args.Error(1)
}

func (m *MockUserRepository) GetByEmail(email string) (*domain.User, error) {
    args := m.Called(email)
    if args.Get(0) == nil {
        return nil, args.Error(1)
    }
    return args.Get(0).(*domain.User), args.Error(1)
}

// ... implement other methods

func TestCreateUser_Success(t *testing.T) {
    // Setup
    mockRepo := new(MockUserRepository)
    usecase := NewUserUsecase(mockRepo)
    
    // Mock expectations
    mockRepo.On("GetByEmail", "test@example.com").Return(nil, errors.New("not found"))
    mockRepo.On("GetByUsername", "testuser").Return(nil, errors.New("not found"))
    mockRepo.On("Create", mock.AnythingOfType("*domain.User")).Return(nil)
    
    // Execute
    user, err := usecase.CreateUser(
        "test@example.com",
        "testuser",
        "Test",
        "User",
        "password123",
    )
    
    // Assert
    assert.NoError(t, err)
    assert.NotNil(t, user)
    assert.Equal(t, "test@example.com", user.Email)
    mockRepo.AssertExpectations(t)
}

func TestCreateUser_EmailExists(t *testing.T) {
    // Setup
    mockRepo := new(MockUserRepository)
    usecase := NewUserUsecase(mockRepo)
    
    existingUser := &domain.User{ID: 1, Email: "test@example.com"}
    
    // Mock expectations
    mockRepo.On("GetByEmail", "test@example.com").Return(existingUser, nil)
    
    // Execute
    user, err := usecase.CreateUser(
        "test@example.com",
        "testuser",
        "Test",
        "User",
        "password123",
    )
    
    // Assert
    assert.Error(t, err)
    assert.Nil(t, user)
    assert.Equal(t, "email already exists", err.Error())
    mockRepo.AssertExpectations(t)
}
```

## 🔗 Integration Testing

### Test Database Setup

```go
// repository/user_repository_test.go
package repository

import (
    "mysql-go-project/internal/domain"
    "testing"
    
    "gorm.io/driver/sqlite"
    "gorm.io/gorm"
    "github.com/stretchr/testify/assert"
)

func setupTestDB(t *testing.T) *gorm.DB {
    // Use SQLite for testing (in-memory)
    db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
    assert.NoError(t, err)
    
    // Run migrations
    err = db.AutoMigrate(&domain.User{}, &domain.Post{})
    assert.NoError(t, err)
    
    return db
}

func TestUserRepository_Create(t *testing.T) {
    db := setupTestDB(t)
    repo := NewUserRepository(db)
    
    user := &domain.User{
        Email:     "test@example.com",
        Username:  "testuser",
        FirstName: "Test",
        LastName:  "User",
        Password:  "password123",
        IsActive:  true,
    }
    
    err := repo.Create(user)
    assert.NoError(t, err)
    assert.NotZero(t, user.ID)
    
    // Verify user was created
    found, err := repo.GetByID(user.ID)
    assert.NoError(t, err)
    assert.Equal(t, user.Email, found.Email)
}
```

## 🎭 Mocking Strategies

### Using Testify Mock

```go
import "github.com/stretchr/testify/mock"

type MockUserRepository struct {
    mock.Mock
}

func (m *MockUserRepository) Create(user *domain.User) error {
    args := m.Called(user)
    return args.Error(0)
}
```

### Using GoMock

```bash
# Install gomock
go install github.com/golang/mock/mockgen@latest

# Generate mocks
mockgen -source=internal/domain/user.go -destination=internal/domain/mocks/user_repository_mock.go
```

## 📊 Test Coverage

### Run Tests với Coverage

```bash
# Run tests với coverage
go test -cover ./...

# Generate coverage report
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out
```

### Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: Cover critical paths
- **E2E Tests**: Cover main user flows

## 🔗 Related Documents

- [04. Code Walkthrough](04-code-walkthrough.md) - Code structure
- [06. Troubleshooting](06-troubleshooting.md) - Debugging
- [12. Best Practices](12-best-practices.md) - Testing best practices

## 📚 References

- [Go Testing](https://golang.org/pkg/testing/)
- [Testify](https://github.com/stretchr/testify)
- [GoMock](https://github.com/golang/mock)










