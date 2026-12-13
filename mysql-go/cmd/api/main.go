package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"mysql-go-project/internal/config"
	"mysql-go-project/internal/database"
	"mysql-go-project/internal/domain"
	"mysql-go-project/internal/repository"
	"mysql-go-project/internal/router"
	"mysql-go-project/internal/usecase"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
)

func main() {
	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		logrus.Fatalf("Failed to load configuration: %v", err)
	}

	// Setup logger
	config.SetupLogger(cfg.Logging.Level)

	logrus.Info("Starting MySQL Go Learning Project...")

	// Connect to database
	db, err := database.Connect(cfg)
	if err != nil {
		logrus.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	logrus.Info("Database connected successfully")

	// Run migrations
	if err := database.Migrate(); err != nil {
		logrus.Fatalf("Failed to run migrations: %v", err)
	}
	logrus.Info("Database migrations completed")

	// Initialize repositories
	userRepo := repository.NewUserRepository(db)
	postRepo := repository.NewPostRepository(db)

	// Initialize usecases
	userUsecase := usecase.NewUserUsecase(userRepo)
	postUsecase := usecase.NewPostUsecase(postRepo, userRepo)

	// Setup router
	gin.SetMode(cfg.Server.GinMode)
	r := router.SetupRouter(userUsecase, postUsecase)

	// Create HTTP server
	srv := &http.Server{
		Addr:    ":" + cfg.Server.Port,
		Handler: r,
	}

	// Start server in a goroutine
	go func() {
		logrus.Infof("Server is running on http://localhost:%s", cfg.Server.Port)
		logrus.Infof("API Documentation:")
		logrus.Infof("  - Users: http://localhost:%s/api/users", cfg.Server.Port)
		logrus.Infof("  - Posts: http://localhost:%s/api/posts", cfg.Server.Port)
		logrus.Infof("  - Health: http://localhost:%s/health", cfg.Server.Port)

		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logrus.Fatalf("Failed to start server: %v", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown the server
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logrus.Info("Shutting down server...")

	// Graceful shutdown with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logrus.Fatalf("Server forced to shutdown: %v", err)
	}

	logrus.Info("Server exited")
}

