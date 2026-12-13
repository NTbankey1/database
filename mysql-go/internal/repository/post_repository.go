package repository

import (
	"mysql-go-project/internal/domain"

	"gorm.io/gorm"
)

// postRepository implements PostRepository interface
// Repository layer - handles all database operations
type postRepository struct {
	db *gorm.DB
}

// NewPostRepository creates a new post repository
func NewPostRepository(db *gorm.DB) domain.PostRepository {
	return &postRepository{db: db}
}

// Create creates a new post
func (r *postRepository) Create(post *domain.Post) error {
	return r.db.Create(post).Error
}

// GetByID retrieves a post by ID
func (r *postRepository) GetByID(id uint) (*domain.Post, error) {
	var post domain.Post
	err := r.db.First(&post, id).Error
	if err != nil {
		return nil, err
	}
	return &post, nil
}

// GetAll retrieves all posts with pagination
func (r *postRepository) GetAll(offset, limit int) ([]domain.Post, error) {
	var posts []domain.Post
	err := r.db.Offset(offset).Limit(limit).Order("created_at DESC").Find(&posts).Error
	return posts, err
}

// GetByAuthor retrieves all posts by a specific author
func (r *postRepository) GetByAuthor(authorID uint) ([]domain.Post, error) {
	var posts []domain.Post
	err := r.db.Where("author_id = ?", authorID).Order("created_at DESC").Find(&posts).Error
	return posts, err
}

// GetPublished retrieves all published posts
func (r *postRepository) GetPublished() ([]domain.Post, error) {
	var posts []domain.Post
	err := r.db.Where("published = ?", true).Order("created_at DESC").Find(&posts).Error
	return posts, err
}

// GetWithAuthor retrieves a post with author information (JOIN query)
// This avoids N+1 problem by loading author in a single query
func (r *postRepository) GetWithAuthor(postID uint) (*domain.Post, error) {
	var post domain.Post
	err := r.db.Preload("Author").First(&post, postID).Error
	if err != nil {
		return nil, err
	}
	return &post, nil
}

// GetAllWithAuthors retrieves all posts with author information (JOIN query)
// Uses Preload to efficiently load authors for multiple posts
func (r *postRepository) GetAllWithAuthors(offset, limit int) ([]domain.Post, error) {
	var posts []domain.Post
	err := r.db.Preload("Author", func(db *gorm.DB) *gorm.DB {
		return db.Select("id, username, first_name, last_name, email")
	}).Offset(offset).Limit(limit).Order("created_at DESC").Find(&posts).Error
	return posts, err
}

// Update updates a post
func (r *postRepository) Update(post *domain.Post) error {
	return r.db.Save(post).Error
}

// Delete deletes a post
func (r *postRepository) Delete(id uint) error {
	return r.db.Delete(&domain.Post{}, id).Error
}

// IncrementViewCount increments the view count of a post
func (r *postRepository) IncrementViewCount(id uint) error {
	return r.db.Model(&domain.Post{}).Where("id = ?", id).UpdateColumn("view_count", gorm.Expr("view_count + ?", 1)).Error
}

// IncrementLikeCount increments the like count of a post
func (r *postRepository) IncrementLikeCount(id uint) error {
	return r.db.Model(&domain.Post{}).Where("id = ?", id).UpdateColumn("like_count", gorm.Expr("like_count + ?", 1)).Error
}

// GetPostCountByAuthor retrieves post count grouped by author (GROUP BY)
func (r *postRepository) GetPostCountByAuthor() ([]domain.PostCountByAuthor, error) {
	var results []domain.PostCountByAuthor

	// Raw SQL query with GROUP BY
	err := r.db.Raw(`
		SELECT 
			author_id,
			COUNT(*) as post_count
		FROM posts
		GROUP BY author_id
		ORDER BY post_count DESC
	`).Scan(&results).Error

	if err != nil {
		return nil, err
	}

	// Load author information for each result
	for i := range results {
		var user domain.User
		if err := r.db.First(&user, results[i].AuthorID).Error; err == nil {
			results[i].Author = &user
		}
	}

	return results, nil
}

// GetPostStats retrieves aggregate statistics for posts (COUNT, AVG, SUM)
func (r *postRepository) GetPostStats() (*domain.PostStats, error) {
	var stats domain.PostStats

	// Raw SQL query with multiple aggregate functions
	err := r.db.Raw(`
		SELECT 
			COUNT(*) as total_posts,
			SUM(CASE WHEN published = true THEN 1 ELSE 0 END) as published_posts,
			AVG(view_count) as average_views,
			SUM(view_count) as total_views,
			SUM(like_count) as total_likes
		FROM posts
	`).Scan(&stats).Error

	return &stats, err
}

// GetAuthorStats retrieves statistics grouped by author (GROUP BY with SUM and AVG)
func (r *postRepository) GetAuthorStats() ([]domain.AuthorStats, error) {
	var results []domain.AuthorStats

	// Raw SQL query with GROUP BY, SUM, and AVG
	err := r.db.Raw(`
		SELECT 
			author_id,
			COUNT(*) as post_count,
			SUM(view_count) as total_views,
			SUM(like_count) as total_likes,
			AVG(view_count) as average_views
		FROM posts
		GROUP BY author_id
		ORDER BY total_views DESC
	`).Scan(&results).Error

	if err != nil {
		return nil, err
	}

	// Load author information for each result
	for i := range results {
		var user domain.User
		if err := r.db.First(&user, results[i].AuthorID).Error; err == nil {
			results[i].Author = &user
		}
	}

	return results, nil
}

