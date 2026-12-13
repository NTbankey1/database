package handler

import (
	"net/http"
	"strconv"

	"mysql-go-project/internal/usecase"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
)

// PostHandler handles HTTP requests for posts
// Handler layer - converts HTTP requests/responses to usecase calls
type PostHandler struct {
	postUsecase usecase.PostUsecase
}

// NewPostHandler creates a new post handler
func NewPostHandler(postUsecase usecase.PostUsecase) *PostHandler {
	return &PostHandler{postUsecase: postUsecase}
}

// CreatePostRequest represents the request body for creating a post
type CreatePostRequest struct {
	Title     string `json:"title" binding:"required"`
	Content   string `json:"content" binding:"required"`
	AuthorID  uint   `json:"author_id" binding:"required"`
	Published bool   `json:"published"`
}

// UpdatePostRequest represents the request body for updating a post
type UpdatePostRequest struct {
	Title     *string `json:"title"`
	Content   *string `json:"content"`
	Published *bool   `json:"published"`
}

// TransferPostsRequest represents the request body for transferring posts
type TransferPostsRequest struct {
	FromUserID uint `json:"from_user_id" binding:"required"`
	ToUserID   uint `json:"to_user_id" binding:"required"`
}

// CreatePost handles POST /api/posts
func (h *PostHandler) CreatePost(c *gin.Context) {
	var req CreatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	post, err := h.postUsecase.CreatePost(
		req.Title,
		req.Content,
		req.AuthorID,
		req.Published,
	)

	if err != nil {
		logrus.WithError(err).Error("Failed to create post")
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Post created successfully",
		"data":    post,
	})
}

// GetPostByID handles GET /api/posts/:id
func (h *PostHandler) GetPostByID(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	post, err := h.postUsecase.GetPostByID(uint(id))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": post})
}

// GetAllPosts handles GET /api/posts
func (h *PostHandler) GetAllPosts(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	posts, err := h.postUsecase.GetAllPosts(page, limit)
	if err != nil {
		logrus.WithError(err).Error("Failed to get posts")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch posts"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": posts,
		"pagination": gin.H{
			"page":  page,
			"limit": limit,
		},
	})
}

// GetPostWithAuthor handles GET /api/posts/:id/with-author
func (h *PostHandler) GetPostWithAuthor(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	post, err := h.postUsecase.GetPostWithAuthor(uint(id))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    post,
		"message": "Post with author (using JOIN)",
	})
}

// GetAllPostsWithAuthors handles GET /api/posts/with-authors
func (h *PostHandler) GetAllPostsWithAuthors(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	posts, err := h.postUsecase.GetAllPostsWithAuthors(page, limit)
	if err != nil {
		logrus.WithError(err).Error("Failed to get posts with authors")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch posts"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    posts,
		"message": "Posts with authors (using JOIN)",
		"pagination": gin.H{
			"page":  page,
			"limit": limit,
		},
	})
}

// GetPublishedPosts handles GET /api/posts/published
func (h *PostHandler) GetPublishedPosts(c *gin.Context) {
	posts, err := h.postUsecase.GetPublishedPosts()
	if err != nil {
		logrus.WithError(err).Error("Failed to get published posts")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch posts"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    posts,
		"message": "Published posts",
	})
}

// GetPostsByAuthor handles GET /api/posts/author/:authorId
func (h *PostHandler) GetPostsByAuthor(c *gin.Context) {
	authorID, err := strconv.ParseUint(c.Param("authorId"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid author ID"})
		return
	}

	posts, err := h.postUsecase.GetPostsByAuthor(uint(authorID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch posts"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": posts})
}

// UpdatePost handles PUT /api/posts/:id
func (h *PostHandler) UpdatePost(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	var req UpdatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	post, err := h.postUsecase.UpdatePost(
		uint(id),
		req.Title,
		req.Content,
		req.Published,
	)

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Post updated successfully",
		"data":    post,
	})
}

// DeletePost handles DELETE /api/posts/:id
func (h *PostHandler) DeletePost(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	if err := h.postUsecase.DeletePost(uint(id)); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Post deleted successfully"})
}

// IncrementViewCount handles POST /api/posts/:id/view
func (h *PostHandler) IncrementViewCount(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	if err := h.postUsecase.IncrementViewCount(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "View count incremented"})
}

// IncrementLikeCount handles POST /api/posts/:id/like
func (h *PostHandler) IncrementLikeCount(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	if err := h.postUsecase.IncrementLikeCount(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Like count incremented"})
}

// GetPostCountByAuthor handles GET /api/posts/stats/by-author
func (h *PostHandler) GetPostCountByAuthor(c *gin.Context) {
	stats, err := h.postUsecase.GetPostCountByAuthor()
	if err != nil {
		logrus.WithError(err).Error("Failed to get post stats by author")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch stats"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    stats,
		"message": "Post count by author (using GROUP BY)",
	})
}

// GetPostStats handles GET /api/posts/stats/overview
func (h *PostHandler) GetPostStats(c *gin.Context) {
	stats, err := h.postUsecase.GetPostStats()
	if err != nil {
		logrus.WithError(err).Error("Failed to get post stats")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch stats"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    stats,
		"message": "Post statistics (using COUNT, AVG, SUM)",
	})
}

// GetAuthorStats handles GET /api/posts/stats/author-stats
func (h *PostHandler) GetAuthorStats(c *gin.Context) {
	stats, err := h.postUsecase.GetAuthorStats()
	if err != nil {
		logrus.WithError(err).Error("Failed to get author stats")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch stats"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    stats,
		"message": "Author statistics (using GROUP BY, SUM, AVG)",
	})
}

// CreatePostWithTransaction handles POST /api/posts/transaction/create
func (h *PostHandler) CreatePostWithTransaction(c *gin.Context) {
	var req CreatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	post, err := h.postUsecase.CreatePostWithTransaction(
		req.Title,
		req.Content,
		req.AuthorID,
		req.Published,
	)

	if err != nil {
		logrus.WithError(err).Error("Failed to create post with transaction")
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Post created successfully using transaction",
		"data":    post,
	})
}

// TransferPosts handles POST /api/posts/transaction/transfer
func (h *PostHandler) TransferPosts(c *gin.Context) {
	var req TransferPostsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	count, err := h.postUsecase.TransferPosts(req.FromUserID, req.ToUserID)
	if err != nil {
		logrus.WithError(err).Error("Failed to transfer posts")
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":          "Posts transferred successfully",
		"transferred_posts": count,
	})
}

