package router

import (
	"mysql-go-project/internal/handler"
	"mysql-go-project/internal/usecase"

	"github.com/gin-gonic/gin"
)

// SetupRouter configures and returns the Gin router
func SetupRouter(userUsecase usecase.UserUsecase, postUsecase usecase.PostUsecase) *gin.Engine {
	router := gin.Default()

	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "healthy",
			"service": "MySQL Go Learning Project",
		})
	})

	// API routes
	api := router.Group("/api")
	{
		// User routes
		userHandler := handler.NewUserHandler(userUsecase)
		users := api.Group("/users")
		{
			users.POST("", userHandler.CreateUser)
			users.GET("", userHandler.GetAllUsers)
			users.GET("/stats/total", userHandler.GetUserStats)
			users.GET("/stats/post-count", userHandler.GetUsersWithPostCount)
			users.GET("/stats/active-min-posts", userHandler.GetActiveUsersWithMinPosts)
			users.GET("/:id", userHandler.GetUserByID)
			users.GET("/:id/posts", userHandler.GetUserWithPosts)
			users.PUT("/:id", userHandler.UpdateUser)
			users.DELETE("/:id", userHandler.DeleteUser)
		}

		// Post routes
		postHandler := handler.NewPostHandler(postUsecase)
		posts := api.Group("/posts")
		{
			posts.POST("", postHandler.CreatePost)
			posts.GET("", postHandler.GetAllPosts)
			posts.GET("/with-authors", postHandler.GetAllPostsWithAuthors)
			posts.GET("/published", postHandler.GetPublishedPosts)
			posts.GET("/stats/overview", postHandler.GetPostStats)
			posts.GET("/stats/by-author", postHandler.GetPostCountByAuthor)
			posts.GET("/stats/author-stats", postHandler.GetAuthorStats)
			posts.GET("/author/:authorId", postHandler.GetPostsByAuthor)
			posts.GET("/:id", postHandler.GetPostByID)
			posts.GET("/:id/with-author", postHandler.GetPostWithAuthor)
			posts.PUT("/:id", postHandler.UpdatePost)
			posts.POST("/:id/view", postHandler.IncrementViewCount)
			posts.POST("/:id/like", postHandler.IncrementLikeCount)
			posts.DELETE("/:id", postHandler.DeletePost)
			posts.POST("/transaction/create", postHandler.CreatePostWithTransaction)
			posts.POST("/transaction/transfer", postHandler.TransferPosts)
		}
	}

	// Root endpoint
	router.GET("/", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"message": "MySQL Go Learning Project API",
			"version": "1.0.0",
			"endpoints": gin.H{
				"users":  "/api/users",
				"posts":  "/api/posts",
				"health": "/health",
			},
		})
	})

	return router
}
