//! User service - Business logic layer
//! 
//! Trách nhiệm:
//! - Business validation (email unique, password strength)
//! - Business logic (password hashing, data transformations)
//! - Orchestrate repository calls
//! - Transaction coordination (if needed)
//! 
//! KHÔNG làm:
//! - HTTP concerns (status codes, JSON serialization)
//! - Raw SQL queries
//! - Database connection management

use crate::models::{CreateUserDto, UpdateUserDto, User};
use crate::repositories::UserRepository;
use crate::utils::error::AppError;
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHasher, SaltString},
    Argon2,
};
use std::sync::Arc;
use uuid::Uuid;

/// User service
/// 
/// Contains business logic for user operations.
/// Depends on UserRepository for data access.
pub struct UserService {
    /// Repository for database operations
    /// 
    /// Why Arc?
    /// - Share repository across async tasks
    /// - Clone is cheap (just increment ref count)
    /// - Thread-safe (Arc implements Send + Sync)
    repository: Arc<UserRepository>,
}

impl UserService {
    /// Create new service instance
    /// 
    /// # Arguments
    /// * `repository` - User repository for data access
    pub fn new(repository: Arc<UserRepository>) -> Self {
        Self { repository }
    }
    
    /// Create new user
    /// 
    /// Business logic flow:
    /// 1. Validate email doesn't exist
    /// 2. Hash password (Argon2id - secure algorithm)
    /// 3. Create user in database
    /// 
    /// # Arguments
    /// * `dto` - User creation data (email, password, full_name)
    /// 
    /// # Returns
    /// Created user with generated ID
    /// 
    /// # Errors
    /// - Duplicate email (business rule: email must be unique)
    /// - Password hashing failure
    /// - Database error
    pub async fn create_user(&self, dto: CreateUserDto) -> Result<User, AppError> {
        // Business validation: Check email uniqueness
        // Note: Database also enforces this with UNIQUE constraint (defense in depth)
        if self.repository.find_by_email(&dto.email).await?.is_some() {
            return Err(AppError::Conflict("Email already exists".to_string()));
        }
        
        // Business logic: Hash password
        // Argon2id = Best algorithm (2015 password hashing competition winner)
        let password_hash = self.hash_password(&dto.password)?;
        
        // Delegate to repository
        let user = self.repository.create(
            dto.email,
            password_hash,
            dto.full_name,
        ).await?;
        
        tracing::info!("User created successfully: {}", user.id);
        Ok(user)
    }
    
    /// Get user by ID
    /// 
    /// # Returns
    /// User if found
    /// 
    /// # Errors
    /// - User not found
    /// - Database error
    pub async fn get_user(&self, id: Uuid) -> Result<User, AppError> {
        self.repository.find_by_id(id).await?
            .ok_or_else(|| AppError::NotFound("User not found".to_string()))
    }
    
    /// Get user by email
    /// 
    /// Used for login flows.
    /// 
    /// # Returns
    /// User if found
    /// 
    /// # Errors
    /// - User not found
    /// - Database error
    pub async fn get_user_by_email(&self, email: &str) -> Result<User, AppError> {
        self.repository.find_by_email(email).await?
            .ok_or_else(|| AppError::NotFound("User not found".to_string()))
    }
    
    /// List all users
    /// 
    /// ⚠️ For production: Add pagination!
    /// 
    /// # Returns
    /// Vector of all users
    pub async fn list_users(&self) -> Result<Vec<User>, AppError> {
        self.repository.list_all().await
    }
    
    /// Update user
    /// 
    /// Business logic:
    /// - Only update provided fields
    /// - Validate new email doesn't conflict
    /// - Update timestamp automatically (handled by repository)
    /// 
    /// # Arguments
    /// * `id` - User ID to update
    /// * `dto` - Update data (email and/or full_name)
    /// 
    /// # Returns
    /// Updated user
    /// 
    /// # Errors
    /// - User not found
    /// - Email conflict
    /// - Database error
    pub async fn update_user(&self, id: Uuid, dto: UpdateUserDto) -> Result<User, AppError> {
        // Business validation: If changing email, check uniqueness
        if let Some(ref new_email) = dto.email {
            // Check if email exists for different user
            if let Some(existing_user) = self.repository.find_by_email(new_email).await? {
                if existing_user.id != id {
                    return Err(AppError::Conflict("Email already exists".to_string()));
                }
            }
        }
        
        // Delegate to repository
        self.repository.update(id, dto.email, dto.full_name).await
    }
    
    /// Delete user
    /// 
    /// # Arguments
    /// * `id` - User ID to delete
    /// 
    /// # Errors
    /// - User not found
    /// - Database error
    /// 
    /// Note: Hard delete. For production, consider soft delete.
    pub async fn delete_user(&self, id: Uuid) -> Result<(), AppError> {
        self.repository.delete(id).await
    }
    
    // Private helper methods
    
    /// Hash password using Argon2id
    /// 
    /// Argon2id properties:
    /// - Memory-hard: Resistant to GPU/ASIC attacks
    /// - Winner of 2015 Password Hashing Competition
    /// - Recommended by OWASP
    /// 
    /// Process:
    /// 1. Generate random salt (unique per password)
    /// 2. Hash password with salt using Argon2
    /// 3. Output contains: algorithm, parameters, salt, hash
    /// 
    /// Output format:
    /// $argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>
    /// 
    /// # Arguments
    /// * `password` - Plain text password
    /// 
    /// # Returns
    /// Hashed password string (contains salt + hash)
    /// 
    /// # Errors
    /// Hashing failure (rare - usually system issue)
    fn hash_password(&self, password: &str) -> Result<String, AppError> {
        // Generate random salt
        // OsRng = OS random number generator (cryptographically secure)
        let salt = SaltString::generate(&mut OsRng);
        
        // Create Argon2 instance with default parameters
        // Default params: m=19456 (19MB RAM), t=2 (2 iterations), p=1 (1 thread)
        let argon2 = Argon2::default();
        
        // Hash password
        let password_hash = argon2
            .hash_password(password.as_bytes(), &salt)
            .map_err(|e| {
                tracing::error!("Password hashing failed: {}", e);
                AppError::InternalError("Failed to hash password".to_string())
            })?
            .to_string();
        
        Ok(password_hash)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::create_pool;
    
    #[tokio::test]
    #[ignore]
    async fn test_create_user_service() {
        let pool = create_pool(
            &std::env::var("TEST_DATABASE_URL")
                .unwrap_or_else(|_| "postgres://postgres:postgres@localhost/test_db".to_string())
        ).await.unwrap();
        
        let repo = Arc::new(UserRepository::new(pool));
        let service = UserService::new(repo);
        
        let dto = CreateUserDto {
            email: format!("test{}@example.com", Uuid::new_v4()),
            password: "password123".to_string(),
            full_name: "Test User".to_string(),
        };
        
        let user = service.create_user(dto).await.unwrap();
        assert_eq!(user.email.ends_with("@example.com"), true);
        
        // Cleanup
        service.delete_user(user.id).await.unwrap();
    }
    
    #[test]
    fn test_hash_password() {
        let pool = PgPool::connect_lazy("postgres://localhost/test").unwrap();
        let repo = Arc::new(UserRepository::new(pool));
        let service = UserService::new(repo);
        
        let hash1 = service.hash_password("password123").unwrap();
        let hash2 = service.hash_password("password123").unwrap();
        
        // Same password → different hashes (different salts)
        assert_ne!(hash1, hash2);
        
        // Hash format check
        assert!(hash1.starts_with("$argon2"));
    }
}
