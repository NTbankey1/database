package usecase

import (
	"errors"
	"mysql-go-project/internal/domain"
)

// UserUsecase defines business logic for users
// Usecase layer - contains business rules and orchestrates repository calls
type UserUsecase interface {
	CreateUser(email, username, firstName, lastName, password string) (*domain.User, error)
	GetUserByID(id uint) (*domain.User, error)
	GetUserByEmail(email string) (*domain.User, error)
	GetAllUsers(page, limit int) ([]domain.User, int64, error)
	UpdateUser(id uint, email, username, firstName, lastName *string, isActive *bool) (*domain.User, error)
	DeleteUser(id uint) error
	GetUserWithPosts(userID uint) (*domain.User, error)
	GetUsersWithPostCount() ([]domain.UserWithPostCount, error)
	GetActiveUsersWithMinPosts(minPosts int) ([]domain.UserWithPostCount, error)
	GetUserStats() (*UserStats, error)
}

// UserStats represents user statistics
type UserStats struct {
	Total    int64 `json:"total"`
	Active   int64 `json:"active"`
	Inactive int64 `json:"inactive"`
}

type userUsecase struct {
	userRepo domain.UserRepository
}

// NewUserUsecase creates a new user usecase
func NewUserUsecase(userRepo domain.UserRepository) UserUsecase {
	return &userUsecase{userRepo: userRepo}
}

// CreateUser creates a new user with validation
func (u *userUsecase) CreateUser(email, username, firstName, lastName, password string) (*domain.User, error) {
	// Business logic validation
	if email == "" {
		return nil, errors.New("email is required")
	}
	if username == "" {
		return nil, errors.New("username is required")
	}
	if firstName == "" {
		return nil, errors.New("first name is required")
	}
	if lastName == "" {
		return nil, errors.New("last name is required")
	}
	if password == "" {
		return nil, errors.New("password is required")
	}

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

// GetUserByID retrieves a user by ID
func (u *userUsecase) GetUserByID(id uint) (*domain.User, error) {
	if id == 0 {
		return nil, errors.New("invalid user ID")
	}
	return u.userRepo.GetByID(id)
}

// GetUserByEmail retrieves a user by email
func (u *userUsecase) GetUserByEmail(email string) (*domain.User, error) {
	if email == "" {
		return nil, errors.New("email is required")
	}
	return u.userRepo.GetByEmail(email)
}

// GetAllUsers retrieves all users with pagination
func (u *userUsecase) GetAllUsers(page, limit int) ([]domain.User, int64, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}

	offset := (page - 1) * limit
	users, err := u.userRepo.GetAll(offset, limit)
	if err != nil {
		return nil, 0, err
	}

	total, err := u.userRepo.Count()
	if err != nil {
		return nil, 0, err
	}

	return users, total, nil
}

// UpdateUser updates a user
func (u *userUsecase) UpdateUser(id uint, email, username, firstName, lastName *string, isActive *bool) (*domain.User, error) {
	user, err := u.userRepo.GetByID(id)
	if err != nil {
		return nil, errors.New("user not found")
	}

	// Update fields if provided
	if email != nil {
		// Check if email already exists (excluding current user)
		existingUser, _ := u.userRepo.GetByEmail(*email)
		if existingUser != nil && existingUser.ID != id {
			return nil, errors.New("email already exists")
		}
		user.Email = *email
	}

	if username != nil {
		// Check if username already exists (excluding current user)
		existingUser, _ := u.userRepo.GetByUsername(*username)
		if existingUser != nil && existingUser.ID != id {
			return nil, errors.New("username already exists")
		}
		user.Username = *username
	}

	if firstName != nil {
		user.FirstName = *firstName
	}

	if lastName != nil {
		user.LastName = *lastName
	}

	if isActive != nil {
		user.IsActive = *isActive
	}

	if err := u.userRepo.Update(user); err != nil {
		return nil, err
	}

	return user, nil
}

// DeleteUser deletes a user (with ON DELETE CASCADE, posts will be deleted automatically)
func (u *userUsecase) DeleteUser(id uint) error {
	user, err := u.userRepo.GetByID(id)
	if err != nil {
		return errors.New("user not found")
	}

	return u.userRepo.Delete(user.ID)
}

// GetUserWithPosts retrieves a user with all their posts (JOIN query)
func (u *userUsecase) GetUserWithPosts(userID uint) (*domain.User, error) {
	if userID == 0 {
		return nil, errors.New("invalid user ID")
	}
	return u.userRepo.GetWithPosts(userID)
}

// GetUsersWithPostCount retrieves users with post count (GROUP BY)
func (u *userUsecase) GetUsersWithPostCount() ([]domain.UserWithPostCount, error) {
	return u.userRepo.GetUsersWithPostCount()
}

// GetActiveUsersWithMinPosts retrieves active users with at least minPosts posts
func (u *userUsecase) GetActiveUsersWithMinPosts(minPosts int) ([]domain.UserWithPostCount, error) {
	if minPosts < 0 {
		minPosts = 0
	}
	return u.userRepo.GetActiveUsersWithMinPosts(minPosts)
}

// GetUserStats retrieves user statistics
func (u *userUsecase) GetUserStats() (*UserStats, error) {
	total, err := u.userRepo.Count()
	if err != nil {
		return nil, err
	}

	active, err := u.userRepo.CountActive()
	if err != nil {
		return nil, err
	}

	return &UserStats{
		Total:    total,
		Active:   active,
		Inactive: total - active,
	}, nil
}

