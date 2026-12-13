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
	// One-to-Many: One user can have many posts
	Posts []Post `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE" json:"posts,omitempty"`
}

// TableName specifies the table name for GORM
func (User) TableName() string {
	return "users"
}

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

// UserWithPostCount represents a user with post count (for aggregate queries)
type UserWithPostCount struct {
	User
	PostCount int64 `json:"post_count"`
}

