# 07. Security - MySQL Go Project

## 📋 Overview

Tài liệu này cung cấp security best practices cho MySQL Go project, bao gồm SQL injection prevention, input validation, authentication, và data encryption.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu các security threats
- ✅ Biết cách prevent SQL injection
- ✅ Hiểu input validation strategies
- ✅ Biết cách secure database connections
- ✅ Hiểu authentication và authorization patterns

## 📚 Prerequisites

- Đã đọc các documents trước
- Kiến thức về web security
- Hiểu về SQL injection

## 🔒 Security Threats

### 1. SQL Injection

**Threat**: Attacker injects malicious SQL code

**Example**:
```go
// ❌ VULNERABLE
query := fmt.Sprintf("SELECT * FROM users WHERE email = '%s'", userInput)
// If userInput = "admin' OR '1'='1"
// Results in: SELECT * FROM users WHERE email = 'admin' OR '1'='1'
```

**Prevention**: GORM uses parameterized queries automatically

```go
// ✅ SAFE - GORM automatically uses parameterized queries
db.Where("email = ?", email).First(&user)
// GORM generates: SELECT * FROM users WHERE email = ? with parameter binding
```

**Why GORM is Safe**:
- All queries use parameterized statements
- User input is automatically escaped
- No string concatenation in SQL

### 2. Input Validation

**Threat**: Invalid or malicious input

**Solution**: Validate input at multiple layers

```go
// Handler layer - HTTP validation
type CreateUserRequest struct {
    Email     string `json:"email" binding:"required,email"`
    Username  string `json:"username" binding:"required,min=3,max=30"`
    FirstName string `json:"first_name" binding:"required"`
    LastName  string `json:"last_name" binding:"required"`
    Password  string `json:"password" binding:"required,min=8"`
}

// Usecase layer - Business validation
func (u *userUsecase) CreateUser(email, username, firstName, lastName, password string) (*domain.User, error) {
    // Validate email format
    if !isValidEmail(email) {
        return nil, errors.New("invalid email format")
    }
    
    // Validate password strength
    if len(password) < 8 {
        return nil, errors.New("password must be at least 8 characters")
    }
    // ...
}
```

**Multi-Layer Validation**:
1. **Handler**: HTTP-level validation (Gin binding)
2. **Usecase**: Business-level validation
3. **Database**: Constraint validation (unique, not null)

### 3. Sensitive Data Exposure

**Threat**: Exposing sensitive data in responses

**Solution**: Hide sensitive fields

```go
// domain/user.go
type User struct {
    Password string `gorm:"type:varchar(255);not null" json:"-"` // Hidden from JSON
    // ...
}
```

**Additional Protection**:
```go
// Create DTO for responses
type UserResponse struct {
    ID        uint   `json:"id"`
    Email     string `json:"email"`
    Username  string `json:"username"`
    FirstName string `json:"first_name"`
    LastName  string `json:"last_name"`
    // Password excluded
}
```

### 4. Authentication & Authorization

**Threat**: Unauthorized access

**Solution**: Implement authentication

```go
// Middleware for authentication
func AuthMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        token := c.GetHeader("Authorization")
        if token == "" {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
            c.Abort()
            return
        }
        
        // Validate token
        userID, err := validateToken(token)
        if err != nil {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
            c.Abort()
            return
        }
        
        // Set user ID in context
        c.Set("userID", userID)
        c.Next()
    }
}
```

## 🔐 Security Best Practices

### 1. Password Hashing

**Never store plain passwords**:

```go
import "golang.org/x/crypto/bcrypt"

// Hash password before storing
func hashPassword(password string) (string, error) {
    bytes, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
    return string(bytes), err
}

// Verify password
func verifyPassword(password, hash string) bool {
    err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
    return err == nil
}

// Usage in usecase
func (u *userUsecase) CreateUser(..., password string) (*domain.User, error) {
    hashedPassword, err := hashPassword(password)
    if err != nil {
        return nil, err
    }
    
    user := &domain.User{
        Password: hashedPassword,  // Store hashed password
        // ...
    }
    // ...
}
```

### 2. Database Connection Security

**Use TLS/SSL**:

```go
// database/database.go
dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local&tls=true",
    cfg.Database.User,
    cfg.Database.Password,
    cfg.Database.Host,
    cfg.Database.Port,
    cfg.Database.Name,
)
```

### 3. Environment Variables

**Never hardcode credentials**:

```go
// config/config.go
type Config struct {
    Database struct {
        Host     string
        Port     string
        User     string
        Password string  // From environment variable
        Name     string
    }
}

// Load from environment
cfg.Database.Password = os.Getenv("DB_PASSWORD")
```

**Use .env file**:
```bash
# .env (not committed to git)
DB_PASSWORD=secure_password_here
```

### 4. Error Message Security

**Don't expose sensitive information**:

```go
// ❌ BAD - Exposes database structure
if err != nil {
    return nil, fmt.Errorf("database error: %v", err)
}

// ✅ GOOD - Generic error message
if err != nil {
    logrus.WithError(err).Error("Failed to create user")
    return nil, errors.New("failed to create user")
}
```

**Error Handling Strategy**:
- Log detailed errors internally
- Return generic errors to clients
- Don't expose stack traces in production

### 5. Input Sanitization

**Sanitize user input**:

```go
import (
    "html"
    "strings"
)

// Sanitize HTML input
func sanitizeInput(input string) string {
    // Remove HTML tags
    sanitized := html.EscapeString(input)
    // Trim whitespace
    sanitized = strings.TrimSpace(sanitized)
    return sanitized
}

// Use in handler
user.FirstName = sanitizeInput(req.FirstName)
```

### 6. Rate Limiting

**Prevent brute force attacks**:

```go
import "github.com/ulule/limiter/v3"

// Rate limiter middleware
func RateLimitMiddleware() gin.HandlerFunc {
    rate := limiter.Rate{
        Period: 1 * time.Minute,
        Limit:  10,  // 10 requests per minute
    }
    
    store := memory.NewStore()
    instance := limiter.New(store, rate)
    
    return func(c *gin.Context) {
        context, err := instance.Get(c, limiter.GetIPKey(c))
        if err != nil {
            c.JSON(500, gin.H{"error": "rate limit error"})
            c.Abort()
            return
        }
        
        if context.Reached {
            c.JSON(429, gin.H{"error": "too many requests"})
            c.Abort()
            return
        }
        
        c.Next()
    }
}
```

## 🛡️ Security Checklist

- [ ] Use parameterized queries (GORM does this automatically)
- [ ] Validate input at handler và usecase layers
- [ ] Hash passwords với bcrypt
- [ ] Hide sensitive fields từ JSON responses
- [ ] Use TLS/SSL cho database connections
- [ ] Store credentials trong environment variables
- [ ] Don't expose sensitive error messages
- [ ] Implement authentication và authorization
- [ ] Sanitize user input
- [ ] Use HTTPS cho API endpoints
- [ ] Implement rate limiting
- [ ] Regular security audits

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts chi tiết
- [06. Troubleshooting](06-troubleshooting.md) - Security issues
- [08. Testing](08-testing.md) - Security testing
- [12. Best Practices](12-best-practices.md) - Security best practices

## 📚 References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Go Security Best Practices](https://go.dev/doc/security/best-practices)
- [GORM Security](https://gorm.io/docs/security.html)










