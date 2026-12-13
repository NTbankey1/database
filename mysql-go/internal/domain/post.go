package domain

import (
	"time"
)

// Post represents a blog post in the system
// Domain entity - pure business logic, no database concerns
type Post struct {
	ID        uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	Title     string    `gorm:"type:varchar(255);not null" json:"title"`
	Content   string    `gorm:"type:text;not null" json:"content"`
	Published bool      `gorm:"default:false;index:idx_post_published" json:"published"`
	ViewCount int       `gorm:"default:0" json:"view_count"`
	LikeCount int       `gorm:"default:0" json:"like_count"`
	CreatedAt time.Time `gorm:"index:idx_post_created_at" json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	// Foreign Key
	// Many-to-One: Many posts belong to one user
	AuthorID uint `gorm:"index:idx_post_author_id;index:idx_post_author_published" json:"author_id"`
	Author   User `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE" json:"author,omitempty"`
}

// TableName specifies the table name for GORM
func (Post) TableName() string {
	return "posts"
}

// PostRepository defines the interface for post data operations
// This is part of the repository pattern - abstraction layer
type PostRepository interface {
	Create(post *Post) error
	GetByID(id uint) (*Post, error)
	GetAll(offset, limit int) ([]Post, error)
	GetByAuthor(authorID uint) ([]Post, error)
	GetPublished() ([]Post, error)
	GetWithAuthor(postID uint) (*Post, error)
	GetAllWithAuthors(offset, limit int) ([]Post, error)
	Update(post *Post) error
	Delete(id uint) error
	IncrementViewCount(id uint) error
	IncrementLikeCount(id uint) error
	GetPostCountByAuthor() ([]PostCountByAuthor, error)
	GetPostStats() (*PostStats, error)
	GetAuthorStats() ([]AuthorStats, error)
}

// PostCountByAuthor represents post count grouped by author
type PostCountByAuthor struct {
	AuthorID  uint   `json:"author_id"`
	PostCount int64  `json:"post_count"`
	Author    *User  `json:"author,omitempty"`
}

// PostStats represents aggregate statistics for posts
type PostStats struct {
	TotalPosts    int64   `json:"total_posts"`
	PublishedPosts int64   `json:"published_posts"`
	AverageViews  float64 `json:"average_views"`
	TotalViews    int64   `json:"total_views"`
	TotalLikes    int64   `json:"total_likes"`
}

// AuthorStats represents statistics grouped by author
type AuthorStats struct {
	AuthorID     uint    `json:"author_id"`
	Author       *User   `json:"author,omitempty"`
	PostCount    int64   `json:"post_count"`
	TotalViews   int64   `json:"total_views"`
	TotalLikes   int64   `json:"total_likes"`
	AverageViews float64 `json:"average_views"`
}

