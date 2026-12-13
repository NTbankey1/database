package database

import (
	"fmt"
	"time"

	"mysql-go-project/internal/config"
	"mysql-go-project/internal/domain"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

// Connect initializes the database connection using GORM
func Connect(cfg *config.Config) (*gorm.DB, error) {
	var err error

	// Configure GORM logger based on environment
	var gormLogger logger.Interface
	if cfg.Server.GinMode == "debug" {
		gormLogger = logger.Default.LogMode(logger.Info)
	} else {
		gormLogger = logger.Default.LogMode(logger.Silent)
	}

	// Open connection with GORM
	DB, err = gorm.Open(mysql.Open(cfg.Database.DSN), &gorm.Config{
		Logger: gormLogger,
		// Disable foreign key checks during migration (for development)
		DisableForeignKeyConstraintWhenMigrating: true,
	})

	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// Get underlying sql.DB to configure connection pool
	sqlDB, err := DB.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get database instance: %w", err)
	}

	// Set connection pool settings
	// MaxOpenConns: maximum number of open connections to the database
	sqlDB.SetMaxOpenConns(25)
	// MaxIdleConns: maximum number of connections in the idle connection pool
	sqlDB.SetMaxIdleConns(5)
	// ConnMaxLifetime: maximum amount of time a connection may be reused
	sqlDB.SetConnMaxLifetime(5 * time.Minute)

	// Test the connection
	if err := sqlDB.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	return DB, nil
}

// Close closes the database connection
func Close() error {
	if DB == nil {
		return nil
	}

	sqlDB, err := DB.DB()
	if err != nil {
		return err
	}

	return sqlDB.Close()
}

// Migrate runs database migrations
func Migrate() error {
	if DB == nil {
		return fmt.Errorf("database connection not initialized")
	}

	// AutoMigrate will create tables, missing columns, indexes, etc.
	// It will NOT delete unused columns to protect your data
	// The order matters for foreign key relationships
	// Parent tables should be migrated before child tables
	return DB.AutoMigrate(
		&domain.User{}, // Parent table - migrate first
		&domain.Post{}, // Child table - migrate after parent
	)
}

