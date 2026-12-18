package usecase

import (
	"errors"
	"mysql-go-project/internal/domain"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

// MockUserRepository is a mock implementation of UserRepository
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

func (m *MockUserRepository) GetByUsername(username string) (*domain.User, error) {
	args := m.Called(username)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.User), args.Error(1)
}

func (m *MockUserRepository) GetAll(offset, limit int) ([]domain.User, error) {
	args := m.Called(offset, limit)
	return args.Get(0).([]domain.User), args.Error(1)
}

func (m *MockUserRepository) Update(user *domain.User) error {
	args := m.Called(user)
	return args.Error(0)
}

func (m *MockUserRepository) Delete(id uint) error {
	args := m.Called(id)
	return args.Error(0)
}

func (m *MockUserRepository) Count() (int64, error) {
	args := m.Called()
	return args.Get(0).(int64), args.Error(1)
}

func (m *MockUserRepository) CountActive() (int64, error) {
	args := m.Called()
	return args.Get(0).(int64), args.Error(1)
}

func (m *MockUserRepository) GetWithPosts(userID uint) (*domain.User, error) {
	args := m.Called(userID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*domain.User), args.Error(1)
}

func (m *MockUserRepository) GetUsersWithPostCount() ([]domain.UserWithPostCount, error) {
	args := m.Called()
	return args.Get(0).([]domain.UserWithPostCount), args.Error(1)
}

func (m *MockUserRepository) GetActiveUsersWithMinPosts(minPosts int) ([]domain.UserWithPostCount, error) {
	args := m.Called(minPosts)
	return args.Get(0).([]domain.UserWithPostCount), args.Error(1)
}

// TestCreateUser tests creating a user
func TestCreateUser(t *testing.T) {
	t.Run("Success", func(t *testing.T) {
		mockRepo := new(MockUserRepository)
		usecase := NewUserUsecase(mockRepo)

		mockRepo.On("GetByEmail", "test@example.com").Return(nil, errors.New("not found"))
		mockRepo.On("GetByUsername", "testuser").Return(nil, errors.New("not found"))
		mockRepo.On("Create", mock.AnythingOfType("*domain.User")).Return(nil)

		user, err := usecase.CreateUser(
			"test@example.com",
			"testuser",
			"Test",
			"User",
			"password123",
		)

		assert.NoError(t, err)
		assert.NotNil(t, user)
		assert.Equal(t, "test@example.com", user.Email)
		mockRepo.AssertExpectations(t)
	})

	t.Run("EmailAlreadyExists", func(t *testing.T) {
		mockRepo := new(MockUserRepository)
		usecase := NewUserUsecase(mockRepo)

		existingUser := &domain.User{ID: 1, Email: "test@example.com"}
		mockRepo.On("GetByEmail", "test@example.com").Return(existingUser, nil)

		user, err := usecase.CreateUser(
			"test@example.com",
			"testuser",
			"Test",
			"User",
			"password123",
		)

		assert.Error(t, err)
		assert.Nil(t, user)
		assert.Contains(t, err.Error(), "email already exists")
		mockRepo.AssertExpectations(t)
	})

	t.Run("MissingFields", func(t *testing.T) {
		mockRepo := new(MockUserRepository)
		usecase := NewUserUsecase(mockRepo)

		user, err := usecase.CreateUser("", "testuser", "Test", "User", "password123")
		assert.Error(t, err)
		assert.Nil(t, user)
		assert.Contains(t, err.Error(), "email is required")
	})
}

// TestGetUserByID tests retrieving a user by ID
func TestGetUserByID(t *testing.T) {
	mockRepo := new(MockUserRepository)
	usecase := NewUserUsecase(mockRepo)

	t.Run("Success", func(t *testing.T) {
		expectedUser := &domain.User{ID: 1, Email: "test@example.com"}
		mockRepo.On("GetByID", uint(1)).Return(expectedUser, nil)

		user, err := usecase.GetUserByID(1)

		assert.NoError(t, err)
		assert.NotNil(t, user)
		assert.Equal(t, uint(1), user.ID)
		mockRepo.AssertExpectations(t)
	})

	t.Run("InvalidID", func(t *testing.T) {
		user, err := usecase.GetUserByID(0)
		assert.Error(t, err)
		assert.Nil(t, user)
	})
}

// TestGetAllUsers tests retrieving all users
func TestGetAllUsers(t *testing.T) {
	mockRepo := new(MockUserRepository)
	usecase := NewUserUsecase(mockRepo)

	t.Run("Success", func(t *testing.T) {
		users := []domain.User{
			{ID: 1, Email: "test1@example.com"},
			{ID: 2, Email: "test2@example.com"},
		}
		mockRepo.On("GetAll", 0, 10).Return(users, nil)
		mockRepo.On("Count").Return(int64(2), nil)

		result, total, err := usecase.GetAllUsers(1, 10)

		assert.NoError(t, err)
		assert.Len(t, result, 2)
		assert.Equal(t, int64(2), total)
		mockRepo.AssertExpectations(t)
	})
}

// TestUpdateUser tests updating a user
func TestUpdateUser(t *testing.T) {
	mockRepo := new(MockUserRepository)
	usecase := NewUserUsecase(mockRepo)

	t.Run("Success", func(t *testing.T) {
		existingUser := &domain.User{ID: 1, Email: "old@example.com", FirstName: "Old"}
		newEmail := "new@example.com"
		newFirstName := "New"

		mockRepo.On("GetByID", uint(1)).Return(existingUser, nil)
		mockRepo.On("GetByEmail", newEmail).Return(nil, errors.New("not found"))
		mockRepo.On("Update", mock.AnythingOfType("*domain.User")).Return(nil)

		user, err := usecase.UpdateUser(1, &newEmail, nil, &newFirstName, nil, nil)

		assert.NoError(t, err)
		assert.NotNil(t, user)
		mockRepo.AssertExpectations(t)
	})

	t.Run("UserNotFound", func(t *testing.T) {
		mockRepo.On("GetByID", uint(999)).Return(nil, errors.New("not found"))

		user, err := usecase.UpdateUser(999, nil, nil, nil, nil, nil)

		assert.Error(t, err)
		assert.Nil(t, user)
		assert.Contains(t, err.Error(), "user not found")
	})
}

// TestDeleteUser tests deleting a user
func TestDeleteUser(t *testing.T) {
	mockRepo := new(MockUserRepository)
	usecase := NewUserUsecase(mockRepo)

	t.Run("Success", func(t *testing.T) {
		existingUser := &domain.User{ID: 1}
		mockRepo.On("GetByID", uint(1)).Return(existingUser, nil)
		mockRepo.On("Delete", uint(1)).Return(nil)

		err := usecase.DeleteUser(1)

		assert.NoError(t, err)
		mockRepo.AssertExpectations(t)
	})

	t.Run("UserNotFound", func(t *testing.T) {
		mockRepo.On("GetByID", uint(999)).Return(nil, errors.New("not found"))

		err := usecase.DeleteUser(999)

		assert.Error(t, err)
		assert.Contains(t, err.Error(), "user not found")
	})
}
