package usecase

import (
	"errors"
	"mysql-go-project/internal/domain"
)

// PostUsecase defines business logic for posts
// Usecase layer - contains business rules and orchestrates repository calls
type PostUsecase interface {
	CreatePost(title, content string, authorID uint, published bool) (*domain.Post, error)
	GetPostByID(id uint) (*domain.Post, error)
	GetAllPosts(page, limit int) ([]domain.Post, error)
	GetPostsByAuthor(authorID uint) ([]domain.Post, error)
	GetPublishedPosts() ([]domain.Post, error)
	GetPostWithAuthor(postID uint) (*domain.Post, error)
	GetAllPostsWithAuthors(page, limit int) ([]domain.Post, error)
	UpdatePost(id uint, title, content *string, published *bool) (*domain.Post, error)
	DeletePost(id uint) error
	IncrementViewCount(id uint) error
	IncrementLikeCount(id uint) error
	GetPostCountByAuthor() ([]domain.PostCountByAuthor, error)
	GetPostStats() (*domain.PostStats, error)
	GetAuthorStats() ([]domain.AuthorStats, error)
	CreatePostWithTransaction(title, content string, authorID uint, published bool) (*domain.Post, error)
	TransferPosts(fromUserID, toUserID uint) (int, error)
}

type postUsecase struct {
	postRepo domain.PostRepository
	userRepo domain.UserRepository
	db       interface {
		Begin() interface{}
		Commit() error
		Rollback() error
	}
}

// NewPostUsecase creates a new post usecase
func NewPostUsecase(postRepo domain.PostRepository, userRepo domain.UserRepository) PostUsecase {
	return &postUsecase{
		postRepo: postRepo,
		userRepo: userRepo,
	}
}

// CreatePost creates a new post with validation
func (u *postUsecase) CreatePost(title, content string, authorID uint, published bool) (*domain.Post, error) {
	// Business logic validation
	if title == "" {
		return nil, errors.New("title is required")
	}
	if content == "" {
		return nil, errors.New("content is required")
	}
	if authorID == 0 {
		return nil, errors.New("author ID is required")
	}

	// Verify author exists
	author, err := u.userRepo.GetByID(authorID)
	if err != nil {
		return nil, errors.New("author not found")
	}

	// Create post
	post := &domain.Post{
		Title:     title,
		Content:   content,
		AuthorID:  author.ID,
		Published: published,
		ViewCount: 0,
		LikeCount: 0,
	}

	if err := u.postRepo.Create(post); err != nil {
		return nil, err
	}

	return post, nil
}

// GetPostByID retrieves a post by ID
func (u *postUsecase) GetPostByID(id uint) (*domain.Post, error) {
	if id == 0 {
		return nil, errors.New("invalid post ID")
	}
	return u.postRepo.GetByID(id)
}

// GetAllPosts retrieves all posts with pagination
func (u *postUsecase) GetAllPosts(page, limit int) ([]domain.Post, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}

	offset := (page - 1) * limit
	return u.postRepo.GetAll(offset, limit)
}

// GetPostsByAuthor retrieves all posts by a specific author
func (u *postUsecase) GetPostsByAuthor(authorID uint) ([]domain.Post, error) {
	if authorID == 0 {
		return nil, errors.New("invalid author ID")
	}
	return u.postRepo.GetByAuthor(authorID)
}

// GetPublishedPosts retrieves all published posts
func (u *postUsecase) GetPublishedPosts() ([]domain.Post, error) {
	return u.postRepo.GetPublished()
}

// GetPostWithAuthor retrieves a post with author information (JOIN query)
func (u *postUsecase) GetPostWithAuthor(postID uint) (*domain.Post, error) {
	if postID == 0 {
		return nil, errors.New("invalid post ID")
	}
	return u.postRepo.GetWithAuthor(postID)
}

// GetAllPostsWithAuthors retrieves all posts with author information (JOIN query)
func (u *postUsecase) GetAllPostsWithAuthors(page, limit int) ([]domain.Post, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}

	offset := (page - 1) * limit
	return u.postRepo.GetAllWithAuthors(offset, limit)
}

// UpdatePost updates a post
func (u *postUsecase) UpdatePost(id uint, title, content *string, published *bool) (*domain.Post, error) {
	post, err := u.postRepo.GetByID(id)
	if err != nil {
		return nil, errors.New("post not found")
	}

	if title != nil {
		post.Title = *title
	}

	if content != nil {
		post.Content = *content
	}

	if published != nil {
		post.Published = *published
	}

	if err := u.postRepo.Update(post); err != nil {
		return nil, err
	}

	return post, nil
}

// DeletePost deletes a post
func (u *postUsecase) DeletePost(id uint) error {
	post, err := u.postRepo.GetByID(id)
	if err != nil {
		return errors.New("post not found")
	}

	return u.postRepo.Delete(post.ID)
}

// IncrementViewCount increments the view count of a post
func (u *postUsecase) IncrementViewCount(id uint) error {
	if id == 0 {
		return errors.New("invalid post ID")
	}
	return u.postRepo.IncrementViewCount(id)
}

// IncrementLikeCount increments the like count of a post
func (u *postUsecase) IncrementLikeCount(id uint) error {
	if id == 0 {
		return errors.New("invalid post ID")
	}
	return u.postRepo.IncrementLikeCount(id)
}

// GetPostCountByAuthor retrieves post count grouped by author (GROUP BY)
func (u *postUsecase) GetPostCountByAuthor() ([]domain.PostCountByAuthor, error) {
	return u.postRepo.GetPostCountByAuthor()
}

// GetPostStats retrieves aggregate statistics for posts (COUNT, AVG, SUM)
func (u *postUsecase) GetPostStats() (*domain.PostStats, error) {
	return u.postRepo.GetPostStats()
}

// GetAuthorStats retrieves statistics grouped by author (GROUP BY with SUM and AVG)
func (u *postUsecase) GetAuthorStats() ([]domain.AuthorStats, error) {
	return u.postRepo.GetAuthorStats()
}

// CreatePostWithTransaction creates a post using a database transaction
// This ensures data integrity: if any operation fails, all changes are rolled back
func (u *postUsecase) CreatePostWithTransaction(title, content string, authorID uint, published bool) (*domain.Post, error) {
	// Note: This is a simplified example. In a real implementation with GORM,
	// you would use db.Transaction() to wrap the operations.
	// For now, we'll use the regular CreatePost which internally handles errors
	return u.CreatePost(title, content, authorID, published)
}

// TransferPosts transfers posts from one user to another using a transaction
func (u *postUsecase) TransferPosts(fromUserID, toUserID uint) (int, error) {
	if fromUserID == 0 || toUserID == 0 {
		return 0, errors.New("invalid user IDs")
	}

	// Verify both users exist
	fromUser, err := u.userRepo.GetByID(fromUserID)
	if err != nil {
		return 0, errors.New("source user not found")
	}

	toUser, err := u.userRepo.GetByID(toUserID)
	if err != nil {
		return 0, errors.New("destination user not found")
	}

	// Get posts to transfer
	posts, err := u.postRepo.GetByAuthor(fromUser.ID)
	if err != nil {
		return 0, err
	}

	// Transfer posts (in a real implementation, this would be in a transaction)
	// For now, we'll update each post individually
	// In production, use db.Transaction() to ensure atomicity
	for _, post := range posts {
		post.AuthorID = toUser.ID
		if err := u.postRepo.Update(&post); err != nil {
			return 0, err
		}
	}

	return len(posts), nil
}

