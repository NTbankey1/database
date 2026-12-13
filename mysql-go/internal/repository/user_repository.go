package repository

import (
	"mysql-go-project/internal/domain"

	"gorm.io/gorm"
)

// userRepository implements UserRepository interface
// Repository layer - handles all database operations
type userRepository struct {
	db *gorm.DB
}

// NewUserRepository creates a new user repository
func NewUserRepository(db *gorm.DB) domain.UserRepository {
	return &userRepository{db: db}
}

// Create creates a new user
func (r *userRepository) Create(user *domain.User) error {
	return r.db.Create(user).Error
}

// GetByID retrieves a user by ID
func (r *userRepository) GetByID(id uint) (*domain.User, error) {
	var user domain.User
	err := r.db.First(&user, id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetByEmail retrieves a user by email (uses index idx_user_email)
func (r *userRepository) GetByEmail(email string) (*domain.User, error) {
	var user domain.User
	err := r.db.Where("email = ?", email).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetByUsername retrieves a user by username (uses index idx_user_username)
func (r *userRepository) GetByUsername(username string) (*domain.User, error) {
	var user domain.User
	err := r.db.Where("username = ?", username).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetAll retrieves all users with pagination
func (r *userRepository) GetAll(offset, limit int) ([]domain.User, error) {
	var users []domain.User
	err := r.db.Offset(offset).Limit(limit).Order("created_at DESC").Find(&users).Error
	return users, err
}

// Update updates a user
func (r *userRepository) Update(user *domain.User) error {
	return r.db.Save(user).Error
}

// Delete deletes a user (with ON DELETE CASCADE, posts will be deleted automatically)
func (r *userRepository) Delete(id uint) error {
	return r.db.Delete(&domain.User{}, id).Error
}

// Count returns the total number of users
func (r *userRepository) Count() (int64, error) {
	var count int64
	err := r.db.Model(&domain.User{}).Count(&count).Error
	return count, err
}

// CountActive returns the number of active users
func (r *userRepository) CountActive() (int64, error) {
	var count int64
	err := r.db.Model(&domain.User{}).Where("is_active = ?", true).Count(&count).Error
	return count, err
}

// GetWithPosts retrieves a user with all their posts (JOIN query)
// This avoids N+1 problem by loading posts in a single query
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

// GetUsersWithPostCount retrieves users with post count (GROUP BY and COUNT)
// Uses raw SQL for complex aggregate queries
func (r *userRepository) GetUsersWithPostCount() ([]domain.UserWithPostCount, error) {
	var results []domain.UserWithPostCount

	// Raw SQL query with LEFT JOIN and GROUP BY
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

// GetActiveUsersWithMinPosts retrieves active users with at least minPosts posts
// Uses INNER JOIN, WHERE, GROUP BY, and HAVING
func (r *userRepository) GetActiveUsersWithMinPosts(minPosts int) ([]domain.UserWithPostCount, error) {
	var results []domain.UserWithPostCount

	// Raw SQL query with INNER JOIN, WHERE, GROUP BY, and HAVING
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

	return results, err
}

