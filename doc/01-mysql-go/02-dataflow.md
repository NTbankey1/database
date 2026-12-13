# 02. Dataflow - MySQL Go

## Overview

Tài liệu này mô tả chi tiết luồng dữ liệu từ HTTP request đến database và ngược lại, bao gồm các sequence diagrams và flowcharts để visualize từng bước.

## Mục Đích

- Hiểu request flow từ client đến database
- Hiểu response flow từ database về client
- Hiểu error handling flow
- Hiểu transaction flow
- Hiểu connection pool flow

## Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu request lifecycle hoàn chỉnh
- ✅ Hiểu cách data flow qua các layers
- ✅ Hiểu error propagation
- ✅ Hiểu transaction management
- ✅ Hiểu connection pool usage

---

## Request Flow Overview

```mermaid
graph LR
    Client[Client] -->|HTTP Request| Router[Router]
    Router --> Handler[Handler]
    Handler --> Usecase[Usecase]
    Usecase --> Repository[Repository]
    Repository --> GORM[GORM]
    GORM --> MySQL[(MySQL)]
    
    MySQL -->|Query Result| GORM
    GORM --> Repository
    Repository --> Usecase
    Usecase --> Handler
    Handler -->|HTTP Response| Client
    
    style Client fill:#e1f5ff
    style Router fill:#fff4e1
    style Handler fill:#ffe1f5
    style Usecase fill:#e1ffe1
    style Repository fill:#f5e1ff
    style GORM fill:#ffe1e1
    style MySQL fill:#e1e1ff
```

---

## Create User Flow

### Sequence Diagram

```mermaid
sequenceDiagram
    participant Client
    participant Router as Gin Router
    participant Handler as UserHandler
    participant Usecase as UserUsecase
    participant Repository as UserRepository
    participant GORM
    participant MySQL as MySQL DB
    
    Client->>Router: POST /api/users<br/>{email, username, ...}
    Router->>Handler: CreateUser(c *gin.Context)
    
    Handler->>Handler: Parse JSON request body
    Handler->>Handler: Validate HTTP input
    
    Handler->>Usecase: CreateUser(email, username, ...)
    
    Usecase->>Usecase: Validate business rules<br/>(email required, etc.)
    Usecase->>Repository: GetByEmail(email)
    Repository->>GORM: db.Where("email = ?", email).First()
    GORM->>MySQL: SELECT * FROM users WHERE email = ?
    MySQL-->>GORM: Result (empty or user)
    GORM-->>Repository: User or error
    Repository-->>Usecase: User or error
    
    alt Email already exists
        Usecase-->>Handler: Error("email already exists")
        Handler->>Client: 400 Bad Request
    else Email is unique
        Usecase->>Usecase: Create User entity
        Usecase->>Repository: Create(user)
        Repository->>GORM: db.Create(user)
        GORM->>MySQL: INSERT INTO users (...)
        MySQL-->>GORM: Success + Generated ID
        GORM-->>Repository: Success
        Repository-->>Usecase: Success
        Usecase-->>Handler: User entity
        Handler->>Handler: Convert to JSON response
        Handler->>Client: 201 Created<br/>{data: user}
    end
```

### Detailed Step-by-Step

#### Step 1: HTTP Request Arrives

```go
// Router receives HTTP request
POST /api/users
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "testuser",
  "first_name": "Test",
  "last_name": "User",
  "password": "password123"
}
```

#### Step 2: Router Routes to Handler

```go
// internal/router/router.go
router.POST("/api/users", userHandler.CreateUser)
```

#### Step 3: Handler Parses Request

```go
// internal/handler/user_handler.go
func (h *UserHandler) CreateUser(c *gin.Context) {
    var req CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    // req now contains parsed JSON data
}
```

#### Step 4: Handler Calls Usecase

```go
user, err := h.userUsecase.CreateUser(
    req.Email,
    req.Username,
    req.FirstName,
    req.LastName,
    req.Password,
)
```

#### Step 5: Usecase Validates Business Rules

```go
// internal/usecase/user_usecase.go
func (u *userUsecase) CreateUser(...) (*domain.User, error) {
    // Business logic validation
    if email == "" {
        return nil, errors.New("email is required")
    }
    
    // Check if email already exists
    existingUser, _ := u.userRepo.GetByEmail(email)
    if existingUser != nil {
        return nil, errors.New("email already exists")
    }
    // ... more validation
}
```

#### Step 6: Repository Performs Database Operation

```go
// internal/repository/user_repository.go
func (r *userRepository) Create(user *domain.User) error {
    return r.db.Create(user).Error
}
```

#### Step 7: GORM Executes SQL

```sql
-- GORM generates and executes:
INSERT INTO users (email, username, first_name, last_name, password, is_active, created_at, updated_at)
VALUES ('user@example.com', 'testuser', 'Test', 'User', 'password123', true, NOW(), NOW());
```

#### Step 8: Response Flows Back

```
MySQL → GORM → Repository → Usecase → Handler → Client
```

---

## Get User by ID Flow

```mermaid
sequenceDiagram
    participant Client
    participant Handler
    participant Usecase
    participant Repository
    participant GORM
    participant MySQL
    
    Client->>Handler: GET /api/users/1
    Handler->>Handler: Parse ID from URL
    Handler->>Usecase: GetUserByID(1)
    
    Usecase->>Usecase: Validate ID (not zero)
    Usecase->>Repository: GetByID(1)
    Repository->>GORM: db.First(&user, 1)
    GORM->>MySQL: SELECT * FROM users WHERE id = 1 LIMIT 1
    
    alt User found
        MySQL-->>GORM: User data
        GORM-->>Repository: User entity
        Repository-->>Usecase: User entity
        Usecase-->>Handler: User entity
        Handler->>Client: 200 OK<br/>{data: user}
    else User not found
        MySQL-->>GORM: No rows
        GORM-->>Repository: Error (record not found)
        Repository-->>Usecase: Error
        Usecase-->>Handler: Error
        Handler->>Client: 404 Not Found<br/>{error: "User not found"}
    end
```

---

## Get User with Posts Flow (JOIN Query)

```mermaid
sequenceDiagram
    participant Client
    participant Handler
    participant Usecase
    participant Repository
    participant GORM
    participant MySQL
    
    Client->>Handler: GET /api/users/1/posts
    Handler->>Usecase: GetUserWithPosts(1)
    Usecase->>Repository: GetWithPosts(1)
    
    Repository->>GORM: db.Preload("Posts").First(&user, 1)
    
    Note over GORM,MySQL: GORM executes 2 queries:
    
    GORM->>MySQL: Query 1: SELECT * FROM users WHERE id = 1
    MySQL-->>GORM: User data
    
    GORM->>MySQL: Query 2: SELECT * FROM posts WHERE author_id = 1 ORDER BY created_at DESC
    MySQL-->>GORM: Posts array
    
    GORM->>GORM: Combine user + posts
    GORM-->>Repository: User with Posts loaded
    Repository-->>Usecase: User with Posts
    Usecase-->>Handler: User with Posts
    Handler->>Client: 200 OK<br/>{data: {user, posts: [...]}}
```

**Key Point:** GORM's `Preload` avoids N+1 problem by loading related data in separate optimized queries.

---

## Error Flow

```mermaid
graph TD
    Start[Request Starts] --> Validate{Validation}
    Validate -->|Pass| Business{Business Rules}
    Validate -->|Fail| HTTPError[HTTP 400 Bad Request]
    
    Business -->|Pass| DB{Database Operation}
    Business -->|Fail| BusinessError[Business Error]
    
    DB -->|Success| Success[200/201 Success]
    DB -->|Not Found| NotFound[404 Not Found]
    DB -->|Constraint Violation| ConstraintError[400 Bad Request]
    DB -->|Connection Error| DBError[500 Internal Server Error]
    
    BusinessError --> Handler[Handler Converts to HTTP]
    NotFound --> Handler
    ConstraintError --> Handler
    DBError --> Handler
    
    Handler --> Client[Client Receives Error]
    HTTPError --> Client
    Success --> Client
    
    style Success fill:#ccffcc
    style HTTPError fill:#ffcccc
    style BusinessError fill:#ffcccc
    style NotFound fill:#ffcccc
    style ConstraintError fill:#ffcccc
    style DBError fill:#ffcccc
```

### Error Propagation Example

```go
// Database error occurs
Repository: db.First(&user, id).Error
  → Error: "record not found"

// Repository returns error
Repository → Usecase: return nil, err

// Usecase checks error
Usecase: if err != nil { return nil, errors.New("user not found") }

// Handler converts to HTTP
Handler: c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})

// Client receives
HTTP 404 Not Found
{
  "error": "User not found"
}
```

---

## Transaction Flow

### Transfer Posts Between Users

```mermaid
sequenceDiagram
    participant Handler
    participant Usecase
    participant Repository
    participant GORM
    participant MySQL
    
    Handler->>Usecase: TransferPosts(fromUserID, toUserID)
    Usecase->>Repository: TransferPosts(fromUserID, toUserID)
    
    Repository->>GORM: db.Transaction(func(tx *gorm.DB) error {
    
    Note over GORM,MySQL: Transaction starts
    
    GORM->>MySQL: BEGIN TRANSACTION
    
    GORM->>MySQL: SELECT * FROM users WHERE id = fromUserID FOR UPDATE
    MySQL-->>GORM: fromUser data
    
    GORM->>MySQL: SELECT * FROM users WHERE id = toUserID FOR UPDATE
    MySQL-->>GORM: toUser data
    
    alt Both users exist
        GORM->>MySQL: UPDATE posts SET author_id = toUserID WHERE author_id = fromUserID
        MySQL-->>GORM: Rows affected
        
        alt Update succeeds
            GORM->>MySQL: COMMIT
            MySQL-->>GORM: Success
            GORM-->>Repository: Success
            Repository-->>Usecase: Success
            Usecase-->>Handler: Success
        else Update fails
            GORM->>MySQL: ROLLBACK
            MySQL-->>GORM: Rolled back
            GORM-->>Repository: Error
            Repository-->>Usecase: Error
            Usecase-->>Handler: Error
        end
    else User not found
        GORM->>MySQL: ROLLBACK
        MySQL-->>GORM: Rolled back
        GORM-->>Repository: Error
        Repository-->>Usecase: Error
        Usecase-->>Handler: Error
    end
```

### Transaction Code Example

```go
// Repository implementation
func (r *postRepository) TransferPosts(fromUserID, toUserID uint) error {
    return r.db.Transaction(func(tx *gorm.DB) error {
        // Check both users exist
        var fromUser, toUser domain.User
        if err := tx.First(&fromUser, fromUserID).Error; err != nil {
            return err // Auto rollback
        }
        if err := tx.First(&toUser, toUserID).Error; err != nil {
            return err // Auto rollback
        }
        
        // Transfer posts
        if err := tx.Model(&domain.Post{}).
            Where("author_id = ?", fromUserID).
            Update("author_id", toUserID).Error; err != nil {
            return err // Auto rollback
        }
        
        return nil // Auto commit
    })
}
```

---

## Connection Pool Flow

```mermaid
stateDiagram-v2
    [*] --> Idle: Connection Created
    Idle --> InUse: Request Arrives
    InUse --> Idle: Query Complete
    InUse --> Closed: Max Lifetime Reached
    Idle --> Closed: Max Idle Time Reached
    Closed --> [*]
    
    note right of Idle
        Max Idle Conns: 5
        Connections waiting
        for requests
    end note
    
    note right of InUse
        Max Open Conns: 25
        Active connections
        handling queries
    end note
```

### Connection Pool Lifecycle

```go
// Application startup
DB, err = gorm.Open(mysql.Open(dsn), &gorm.Config{...})

// Get underlying sql.DB
sqlDB, _ := DB.DB()

// Configure pool
sqlDB.SetMaxOpenConns(25)        // Max concurrent connections
sqlDB.SetMaxIdleConns(5)         // Max idle connections
sqlDB.SetConnMaxLifetime(5 * time.Minute) // Connection lifetime

// Request arrives
Repository: db.Create(user)
  → GORM requests connection from pool
  → Pool checks for idle connection
  → If available: reuse idle connection
  → If not: create new connection (if under max)
  → Execute query
  → Return connection to pool (idle state)
```

### Connection Pool States

```mermaid
graph LR
    Pool[Connection Pool<br/>Max: 25, Idle: 5]
    
    Pool -->|Request| Check{Available?}
    Check -->|Idle Available| Reuse[Reuse Idle]
    Check -->|No Idle, Under Max| Create[Create New]
    Check -->|At Max| Wait[Wait for Available]
    
    Reuse --> Execute[Execute Query]
    Create --> Execute
    Wait --> Execute
    
    Execute --> Return[Return to Pool]
    Return --> Pool
    
    style Pool fill:#e1e1ff
    style Execute fill:#ffe1e1
```

---

## Request Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Received: HTTP Request
    Received --> Parsing: Route Matched
    Parsing --> Validating: Parse JSON
    Validating --> Processing: Validate Input
    Processing --> Querying: Business Logic
    Querying --> Responding: Database Query
    Responding --> [*]: HTTP Response
    
    Validating --> Error: Validation Failed
    Processing --> Error: Business Rule Failed
    Querying --> Error: Database Error
    
    Error --> [*]: Error Response
```

---

## Complete Request-Response Cycle

```mermaid
graph TB
    Start[Client Sends Request] --> Router[Router Receives]
    Router --> Handler[Handler Parses]
    Handler --> Validate1{HTTP Valid?}
    Validate1 -->|No| Error1[400 Bad Request]
    Validate1 -->|Yes| Usecase[Usecase Validates]
    
    Usecase --> Validate2{Business Valid?}
    Validate2 -->|No| Error2[400 Bad Request]
    Validate2 -->|Yes| Repo[Repository Queries]
    
    Repo --> DB{DB Success?}
    DB -->|No| Error3[404/500 Error]
    DB -->|Yes| Data[Data Retrieved]
    
    Data --> Usecase2[Usecase Processes]
    Usecase2 --> Handler2[Handler Formats]
    Handler2 --> Response[200 OK Response]
    
    Error1 --> Client[Client Receives]
    Error2 --> Client
    Error3 --> Client
    Response --> Client
    
    style Start fill:#e1f5ff
    style Response fill:#ccffcc
    style Error1 fill:#ffcccc
    style Error2 fill:#ffcccc
    style Error3 fill:#ffcccc
    style Client fill:#e1f5ff
```

---

## Key Takeaways

1. **Request flows inward**: Client → Router → Handler → Usecase → Repository → Database
2. **Response flows outward**: Database → Repository → Usecase → Handler → Client
3. **Errors propagate upward**: Each layer can handle or propagate errors
4. **Transactions ensure atomicity**: All operations succeed or all fail
5. **Connection pool optimizes**: Reuses connections instead of creating new ones

---

## References

- [GORM Documentation - Transactions](https://gorm.io/docs/transactions.html)
- [GORM Documentation - Connection Pool](https://gorm.io/docs/connecting_to_the_database.html#Connection-Pool)
- [Go HTTP Server](https://golang.org/pkg/net/http/)

---

**Next:** [03. Concepts](03-concepts.md) - Giải thích chi tiết các concepts
