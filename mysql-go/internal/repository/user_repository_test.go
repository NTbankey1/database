package repository

import (
	"mysql-go-project/internal/domain"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/suite"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

// UserRepositoryTestSuite defines the test suite
type UserRepositoryTestSuite struct {
	suite.Suite
	db        *gorm.DB
	userRepo  domain.UserRepository
	testUser  *domain.User
	testUser2 *domain.User
}

// SetupTest runs before each test
func (suite *UserRepositoryTestSuite) SetupTest() {
	// Use SQLite in-memory database for testing
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		suite.T().Fatal("Failed to connect to test database:", err)
	}

	// Run migrations
	err = db.AutoMigrate(&domain.User{}, &domain.Post{})
	if err != nil {
		suite.T().Fatal("Failed to migrate test database:", err)
	}

	suite.db = db
	suite.userRepo = NewUserRepository(db)

	// Create test users
	suite.testUser = &domain.User{
		Email:     "test@example.com",
		Username:  "testuser",
		FirstName: "Test",
		LastName:  "User",
		Password:  "password123",
		IsActive:  true,
	}

	suite.testUser2 = &domain.User{
		Email:     "test2@example.com",
		Username:  "testuser2",
		FirstName: "Test",
		LastName:  "User2",
		Password:  "password123",
		IsActive:  false,
	}
}

// TearDownTest runs after each test
func (suite *UserRepositoryTestSuite) TearDownTest() {
	// Clean up is handled by in-memory database
}

// TestCreateUser tests creating a user
func (suite *UserRepositoryTestSuite) TestCreateUser() {
	err := suite.userRepo.Create(suite.testUser)
	assert.NoError(suite.T(), err)
	assert.NotZero(suite.T(), suite.testUser.ID)
}

// TestGetUserByID tests retrieving a user by ID
func (suite *UserRepositoryTestSuite) TestGetUserByID() {
	// Create user first
	err := suite.userRepo.Create(suite.testUser)
	assert.NoError(suite.T(), err)

	// Retrieve user
	user, err := suite.userRepo.GetByID(suite.testUser.ID)
	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), user)
	assert.Equal(suite.T(), suite.testUser.Email, user.Email)
	assert.Equal(suite.T(), suite.testUser.Username, user.Username)
}

// TestGetUserByEmail tests retrieving a user by email
func (suite *UserRepositoryTestSuite) TestGetUserByEmail() {
	// Create user first
	err := suite.userRepo.Create(suite.testUser)
	assert.NoError(suite.T(), err)

	// Retrieve user by email
	user, err := suite.userRepo.GetByEmail(suite.testUser.Email)
	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), user)
	assert.Equal(suite.T(), suite.testUser.Email, user.Email)
}

// TestGetAllUsers tests retrieving all users with pagination
func (suite *UserRepositoryTestSuite) TestGetAllUsers() {
	// Create multiple users
	suite.userRepo.Create(suite.testUser)
	suite.userRepo.Create(suite.testUser2)

	// Retrieve all users
	users, err := suite.userRepo.GetAll(0, 10)
	assert.NoError(suite.T(), err)
	assert.Len(suite.T(), users, 2)
}

// TestUpdateUser tests updating a user
func (suite *UserRepositoryTestSuite) TestUpdateUser() {
	// Create user first
	err := suite.userRepo.Create(suite.testUser)
	assert.NoError(suite.T(), err)

	// Update user
	suite.testUser.FirstName = "Updated"
	err = suite.userRepo.Update(suite.testUser)
	assert.NoError(suite.T(), err)

	// Verify update
	user, err := suite.userRepo.GetByID(suite.testUser.ID)
	assert.NoError(suite.T(), err)
	assert.Equal(suite.T(), "Updated", user.FirstName)
}

// TestDeleteUser tests deleting a user
func (suite *UserRepositoryTestSuite) TestDeleteUser() {
	// Create user first
	err := suite.userRepo.Create(suite.testUser)
	assert.NoError(suite.T(), err)

	// Delete user
	err = suite.userRepo.Delete(suite.testUser.ID)
	assert.NoError(suite.T(), err)

	// Verify deletion
	user, err := suite.userRepo.GetByID(suite.testUser.ID)
	assert.Error(suite.T(), err)
	assert.Nil(suite.T(), user)
}

// TestCount tests counting users
func (suite *UserRepositoryTestSuite) TestCount() {
	// Create users
	suite.userRepo.Create(suite.testUser)
	suite.userRepo.Create(suite.testUser2)

	// Count users
	count, err := suite.userRepo.Count()
	assert.NoError(suite.T(), err)
	assert.Equal(suite.T(), int64(2), count)
}

// TestCountActive tests counting active users
func (suite *UserRepositoryTestSuite) TestCountActive() {
	// Create users
	assert.NoError(suite.T(), suite.userRepo.Create(suite.testUser))  // Active
	assert.NoError(suite.T(), suite.userRepo.Create(suite.testUser2)) // Inactive

	// GORM skips zero-value bool fields that have a `default:true` tag on Create,
	// so flip the second user to inactive explicitly.
	err := suite.db.Model(&domain.User{}).Where("id = ?", suite.testUser2.ID).Update("is_active", false).Error
	assert.NoError(suite.T(), err)

	// Count active users
	count, err := suite.userRepo.CountActive()
	assert.NoError(suite.T(), err)
	assert.Equal(suite.T(), int64(1), count)
}

// TestUserRepositorySuite runs all tests
func TestUserRepositorySuite(t *testing.T) {
	suite.Run(t, new(UserRepositoryTestSuite))
}
