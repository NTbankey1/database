# 🗄️ MySQL Go Learning Project - Backend với Clean Architecture

Dự án backend học tập toàn diện về MySQL với Go, sử dụng Clean Architecture, GORM, và các best practices trong phát triển backend.

## 📋 Mục Lục

- [Tổng Quan](#tổng-quan)
- [Tại Sao Chọn GORM?](#tại-sao-chọn-gorm)
- [Clean Architecture](#clean-architecture)
- [Cấu Trúc Dự Án](#cấu-trúc-dự-án)
- [Thiết Kế Database Schema](#thiết-kế-database-schema)
- [Cài Đặt và Chạy Dự Án](#cài-đặt-và-chạy-dự-án)
- [API Endpoints](#api-endpoints)
- [Các Tính Năng MySQL Được Học](#các-tính-năng-mysql-được-học)
- [Tối Ưu Hóa Truy Vấn](#tối-ưu-hóa-truy-vấn)
- [Testing](#testing)
- [Tài Liệu Tham Khảo](#tài-liệu-tham-khảo)

---

## 🎯 Tổng Quan

Dự án này là một hệ thống backend hoàn chỉnh để học và hiểu sâu về MySQL trong Go, bao gồm:

- ✅ **Clean Architecture** - Tách biệt rõ ràng các tầng
- ✅ **CRUD Operations** đầy đủ
- ✅ **JOIN Queries** (INNER JOIN, LEFT JOIN)
- ✅ **Aggregate Functions** (COUNT, AVG, SUM, MAX, MIN)
- ✅ **GROUP BY** và **HAVING**
- ✅ **Transactions** để đảm bảo tính toàn vẹn dữ liệu
- ✅ **Indexes** và tác động đến hiệu năng
- ✅ **Foreign Keys** và **Constraints** (ON DELETE CASCADE)
- ✅ **Migration System** với GORM AutoMigrate
- ✅ **Unit Tests** với Testify
- ✅ **Docker Compose** để chạy MySQL và API

---

## 🤔 Tại Sao Chọn GORM?

### So Sánh GORM vs sqlx

| Tiêu Chí | GORM | sqlx |
|----------|------|------|
| **Type Safety** | ✅ Struct-based, type-safe | ⚠️ Cần map thủ công |
| **ORM Features** | ✅ Full ORM với relationships | ❌ Chỉ là query builder |
| **Migrations** | ✅ AutoMigrate tự động | ❌ Cần tool riêng (goose) |
| **Relationships** | ✅ Dễ dàng với Preload | ⚠️ Phải viết JOIN thủ công |
| **Learning Curve** | ✅ Dễ học cho người mới | ⚠️ Cần hiểu SQL sâu |
| **Performance** | ✅ Tốt với connection pooling | ✅ Tốt, gần raw SQL |
| **Raw Queries** | ✅ Hỗ trợ Raw SQL | ✅ Raw SQL là chính |
| **Code Generation** | ✅ Tự động từ struct | ❌ Không có |

### Lý Do Chọn GORM:

1. **Developer Experience**: GORM giúp viết code nhanh hơn với AutoMigrate, Preload relationships
2. **Type Safety**: Struct-based queries giảm lỗi runtime
3. **Migrations**: AutoMigrate tự động tạo tables, indexes, foreign keys
4. **Relationships**: Dễ dàng làm việc với One-to-Many, Many-to-One
5. **Raw SQL Support**: Vẫn có thể dùng raw SQL khi cần performance cao

### Khi Nào Nên Dùng sqlx:

- Khi cần performance cực cao và control hoàn toàn SQL queries
- Khi làm việc với queries phức tạp không phù hợp với ORM
- Khi team đã quen với SQL và muốn viết queries thủ công

---

## 🏗️ Clean Architecture

### Kiến Trúc Tổng Quan

```
┌─────────────────────────────────────────┐
│         Handler Layer (HTTP)            │
│  - Converts HTTP requests/responses     │
│  - Input validation                     │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         Usecase Layer (Business)        │
│  - Business logic                       │
│  - Orchestrates repository calls       │
│  - Validation rules                     │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Repository Layer (Data Access)     │
│  - Database operations                  │
│  - Implements domain interfaces         │
│  - No business logic                    │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         Domain Layer (Entities)          │
│  - Pure business entities               │
│  - No database concerns                 │
│  - Repository interfaces                │
└─────────────────────────────────────────┘
```

### Lợi Ích của Clean Architecture:

1. **Separation of Concerns**: Mỗi layer có trách nhiệm riêng biệt
2. **Testability**: Dễ dàng mock dependencies để test
3. **Maintainability**: Thay đổi một layer không ảnh hưởng layer khác
4. **Scalability**: Dễ dàng thêm features mới
5. **Independence**: Có thể thay đổi database hoặc framework mà không ảnh hưởng business logic

### Luồng Dữ Liệu:

```
HTTP Request → Handler → Usecase → Repository → Database
                                    ↓
HTTP Response ← Handler ← Usecase ← Repository ← Database
```

---

## 📁 Cấu Trúc Dự Án

```
mysql-go-project/
├── cmd/
│   └── api/
│       └── main.go              # Entry point
├── internal/
│   ├── config/                  # Configuration
│   │   └── config.go
│   ├── database/                # Database connection
│   │   └── database.go
│   ├── domain/                  # Domain entities & interfaces
│   │   ├── user.go
│   │   └── post.go
│   ├── repository/              # Data access layer
│   │   ├── user_repository.go
│   │   ├── post_repository.go
│   │   └── *_test.go
│   ├── usecase/                 # Business logic layer
│   │   ├── user_usecase.go
│   │   ├── post_usecase.go
│   │   └── *_test.go
│   ├── handler/                 # HTTP handlers
│   │   ├── user_handler.go
│   │   └── post_handler.go
│   └── router/                  # Routing
│       └── router.go
├── docker/
│   └── mysql/
│       └── init.sql
├── migrations/                   # Database migrations (optional)
├── docker-compose.yml
├── Dockerfile
├── go.mod
├── go.sum
└── README.md
```

---

## 🗄️ Thiết Kế Database Schema

### ERD (Entity Relationship Diagram)

```
┌─────────────┐         ┌─────────────┐
│    User     │         │    Post     │
├─────────────┤         ├─────────────┤
│ id (PK)     │◄────────┤ author_id(FK)│
│ email       │   1:N   │ id (PK)     │
│ username    │         │ title       │
│ first_name  │         │ content     │
│ last_name   │         │ published   │
│ password    │         │ view_count  │
│ is_active   │         │ like_count  │
│ created_at  │         │ created_at │
│ updated_at  │         │ updated_at │
└─────────────┘         └─────────────┘
```

### Mô Tả Chi Tiết

#### **Bảng `users`**

| Cột | Kiểu | Mô Tả | Constraints |
|-----|------|-------|-------------|
| `id` | INT UNSIGNED | Primary Key | AUTO_INCREMENT, NOT NULL |
| `email` | VARCHAR(255) | Email người dùng | UNIQUE, NOT NULL, INDEX |
| `username` | VARCHAR(100) | Tên đăng nhập | UNIQUE, NOT NULL, INDEX |
| `first_name` | VARCHAR(100) | Tên | NOT NULL |
| `last_name` | VARCHAR(100) | Họ | NOT NULL |
| `password` | VARCHAR(255) | Mật khẩu (đã hash) | NOT NULL |
| `is_active` | BOOLEAN | Trạng thái hoạt động | DEFAULT true, INDEX |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT NOW(), INDEX |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | ON UPDATE NOW() |

**Indexes:**
- `idx_user_email`: Index trên `email` để tăng tốc lookup
- `idx_user_username`: Index trên `username` để tăng tốc tìm kiếm
- `idx_user_is_active`: Index trên `is_active` để filter nhanh
- `idx_user_created_at`: Index trên `created_at` để sắp xếp theo thời gian

#### **Bảng `posts`**

| Cột | Kiểu | Mô Tả | Constraints |
|-----|------|-------|-------------|
| `id` | INT UNSIGNED | Primary Key | AUTO_INCREMENT, NOT NULL |
| `title` | VARCHAR(255) | Tiêu đề bài viết | NOT NULL |
| `content` | TEXT | Nội dung bài viết | NOT NULL |
| `published` | BOOLEAN | Đã xuất bản chưa | DEFAULT false, INDEX |
| `view_count` | INT | Số lượt xem | DEFAULT 0 |
| `like_count` | INT | Số lượt thích | DEFAULT 0 |
| `author_id` | INT UNSIGNED | Foreign Key đến User | NOT NULL, INDEX, ON DELETE CASCADE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT NOW(), INDEX |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | ON UPDATE NOW() |

**Foreign Key:**
- `author_id` → `users.id` với `ON DELETE CASCADE`
  - Khi xóa user, tất cả posts của user đó sẽ tự động bị xóa
  - Đảm bảo tính toàn vẹn dữ liệu

**Indexes:**
- `idx_post_author_id`: Index trên `author_id` để tăng tốc JOIN với User
- `idx_post_published`: Index trên `published` để filter published posts
- `idx_post_created_at`: Index trên `created_at` để sắp xếp theo thời gian
- `idx_post_author_published`: Composite index cho truy vấn phức tạp

### Quan Hệ (Relationships)

- **User → Post**: 1-N (One-to-Many)
  - Một user có thể có nhiều posts
  - Một post chỉ thuộc về một user
  - Implemented bằng Foreign Key `author_id` trong bảng `posts`

---

## 🚀 Cài Đặt và Chạy Dự Án

### Yêu Cầu Hệ Thống

- Go >= 1.21
- Docker và Docker Compose
- MySQL 8.0+ (nếu không dùng Docker)

### Bước 1: Clone và Cài Đặt Dependencies

```bash
cd mysql-go-project
go mod download
```

### Bước 2: Cấu Hình Environment Variables

Tạo file `.env` từ `.env.example`:

```bash
cp .env.example .env
```

Chỉnh sửa `.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=mysql_user
DB_PASSWORD=mysql_password
DB_NAME=mysql_go_db
PORT=8080
GIN_MODE=debug
LOG_LEVEL=info
```

### Bước 3: Chạy MySQL với Docker Compose

```bash
docker-compose up -d mysql
```

Kiểm tra MySQL đã chạy:

```bash
docker-compose ps
```

### Bước 4: Chạy Migrations

Migrations sẽ tự động chạy khi start server (GORM AutoMigrate).

### Bước 5: Chạy Server

```bash
# Development mode
go run cmd/api/main.go

# Hoặc build và chạy
go build -o bin/api cmd/api/main.go
./bin/api
```

Server sẽ chạy tại: `http://localhost:8080`

### Bước 6: Chạy với Docker Compose (Tùy chọn)

```bash
# Build và chạy cả MySQL và API
docker-compose up --build

# Chạy ở background
docker-compose up -d
```

---

## 📡 API Endpoints

### Users

| Method | Endpoint | Mô Tả |
|--------|----------|-------|
| POST | `/api/users` | Tạo user mới |
| GET | `/api/users` | Lấy danh sách users (pagination) |
| GET | `/api/users/:id` | Lấy user theo ID |
| GET | `/api/users/:id/posts` | Lấy user với posts (JOIN) |
| GET | `/api/users/stats/post-count` | Users với số lượng posts (GROUP BY) |
| GET | `/api/users/stats/active-min-posts` | Active users có ≥ N posts |
| GET | `/api/users/stats/total` | Tổng số users (COUNT) |
| PUT | `/api/users/:id` | Cập nhật user |
| DELETE | `/api/users/:id` | Xóa user (CASCADE) |

### Posts

| Method | Endpoint | Mô Tả |
|--------|----------|-------|
| POST | `/api/posts` | Tạo post mới |
| GET | `/api/posts` | Lấy danh sách posts |
| GET | `/api/posts/with-authors` | Posts với author info (JOIN) |
| GET | `/api/posts/published` | Published posts với authors |
| GET | `/api/posts/:id` | Lấy post theo ID |
| GET | `/api/posts/:id/with-author` | Post với author (JOIN) |
| GET | `/api/posts/author/:authorId` | Posts của một author |
| GET | `/api/posts/stats/overview` | Thống kê tổng hợp (COUNT, AVG, SUM) |
| GET | `/api/posts/stats/by-author` | Thống kê posts theo author (GROUP BY) |
| GET | `/api/posts/stats/author-stats` | Thống kê views/likes theo author |
| PUT | `/api/posts/:id` | Cập nhật post |
| POST | `/api/posts/:id/view` | Tăng view count |
| POST | `/api/posts/:id/like` | Tăng like count |
| DELETE | `/api/posts/:id` | Xóa post |
| POST | `/api/posts/transaction/create` | Tạo post với transaction |
| POST | `/api/posts/transaction/transfer` | Transfer posts (Transaction) |

### Health Check

| Method | Endpoint | Mô Tả |
|--------|----------|-------|
| GET | `/health` | Kiểm tra trạng thái server và database |

### Ví Dụ Request

#### Tạo User

```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "first_name": "Test",
    "last_name": "User",
    "password": "password123"
  }'
```

#### Tạo Post

```bash
curl -X POST http://localhost:8080/api/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "content": "This is the content of my first post",
    "author_id": 1,
    "published": true
  }'
```

#### Lấy Posts với Authors (JOIN)

```bash
curl http://localhost:8080/api/posts/with-authors?page=1&limit=10
```

#### Thống Kê Posts (Aggregate)

```bash
curl http://localhost:8080/api/posts/stats/overview
```

---

## 📚 Các Tính Năng MySQL Được Học

### 1. CRUD Operations

#### CREATE
```go
// Tạo user mới
user := &domain.User{
    Email:     "user@example.com",
    Username:  "username",
    FirstName: "First",
    LastName:  "Last",
    Password:  "hashed_password",
}
err := userRepo.Create(user)
```

#### READ
```go
// Lấy user theo ID
user, err := userRepo.GetByID(1)

// Lấy tất cả users với pagination
users, err := userRepo.GetAll(0, 10)
```

#### UPDATE
```go
// Cập nhật user
user.FirstName = "Updated"
err := userRepo.Update(user)
```

#### DELETE
```go
// Xóa user (với ON DELETE CASCADE, posts sẽ tự động bị xóa)
err := userRepo.Delete(userID)
```

### 2. JOIN Queries

#### INNER JOIN (Preload trong GORM)
```go
// Lấy post với author info
post, err := postRepo.GetWithAuthor(postID)
// GORM tự động JOIN với bảng users
```

#### LEFT JOIN (Preload với relationships)
```go
// Lấy user với posts (LEFT JOIN)
user, err := userRepo.GetWithPosts(userID)
// GORM tự động LEFT JOIN với bảng posts
```

#### Tránh N+1 Problem

**❌ Bad (N+1 queries):**
```go
posts, _ := postRepo.GetAll(0, 10)
for _, post := range posts {
    author, _ := userRepo.GetByID(post.AuthorID) // N queries
}
```

**✅ Good (1 query với Preload):**
```go
posts, err := postRepo.GetAllWithAuthors(0, 10)
// GORM tự động JOIN authors trong một query
```

### 3. Aggregate Functions

#### COUNT
```go
// Đếm tổng số users
total, err := userRepo.Count()

// Đếm users active
active, err := userRepo.CountActive()
```

#### AVG (Average)
```go
// Tính trung bình view count
stats, err := postRepo.GetPostStats()
avgViews := stats.AverageViews
```

#### SUM
```go
// Tính tổng views và likes
stats, err := postRepo.GetPostStats()
totalViews := stats.TotalViews
totalLikes := stats.TotalLikes
```

### 4. GROUP BY và HAVING

#### GROUP BY
```go
// Đếm số posts theo author
stats, err := postRepo.GetPostCountByAuthor()
// Sử dụng raw SQL với GROUP BY
```

#### GROUP BY với Raw SQL
```go
// Thống kê views và likes theo author
stats, err := postRepo.GetAuthorStats()
// Raw SQL: GROUP BY author_id với SUM và AVG
```

#### HAVING
```go
// Lấy authors có ít nhất N posts
users, err := userRepo.GetActiveUsersWithMinPosts(minPosts)
// Raw SQL: HAVING COUNT(p.id) >= minPosts
```

### 5. Transactions

Transactions đảm bảo tính toàn vẹn dữ liệu: nếu một operation fail, tất cả sẽ rollback.

```go
// Với GORM, sử dụng Transaction method
err := db.Transaction(func(tx *gorm.DB) error {
    // Tất cả operations trong transaction
    if err := tx.Create(&user).Error; err != nil {
        return err // Rollback tự động
    }
    if err := tx.Create(&post).Error; err != nil {
        return err // Rollback tự động
    }
    return nil // Commit
})
```

**Ví dụ thực tế: Transfer posts**
```go
// Transfer posts từ user này sang user khác
err := db.Transaction(func(tx *gorm.DB) error {
    // Kiểm tra cả hai users đều tồn tại
    var fromUser, toUser domain.User
    tx.First(&fromUser, fromUserID)
    tx.First(&toUser, toUserID)
    
    // Transfer posts
    tx.Model(&domain.Post{}).
        Where("author_id = ?", fromUserID).
        Update("author_id", toUserID)
    
    return nil
})
```

### 6. Indexes và Performance

#### Tại Sao Cần Indexes?

Indexes giúp MySQL tìm kiếm dữ liệu nhanh hơn, tương tự như index trong sách.

**Ví dụ:**
- Không có index: MySQL phải scan toàn bộ bảng (Full Table Scan)
- Có index: MySQL sử dụng index để tìm nhanh (Index Lookup)

#### Indexes Trong GORM

```go
type User struct {
    Email    string `gorm:"uniqueIndex:idx_user_email"`
    Username string `gorm:"uniqueIndex:idx_user_username"`
    IsActive bool   `gorm:"index:idx_user_is_active"`
}
```

#### Composite Index

```go
type Post struct {
    AuthorID  uint `gorm:"index:idx_post_author_id;index:idx_post_author_published"`
    Published bool `gorm:"index:idx_post_author_published"`
}
```

Composite index hữu ích khi query filter theo nhiều cột:
```sql
SELECT * FROM posts WHERE author_id = 1 AND published = true;
```

#### Phân Tích Query với EXPLAIN

```sql
-- Xem execution plan
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com';

-- Kết quả sẽ cho biết:
-- - type: ref (sử dụng index) vs ALL (full table scan)
-- - key: index được sử dụng
-- - rows: số rows được scan
```

**Ví dụ trong Go:**
```go
// Sử dụng GORM để xem query plan
var result []map[string]interface{}
db.Raw("EXPLAIN SELECT * FROM users WHERE email = ?", email).Scan(&result)
fmt.Println(result)
```

### 7. Foreign Keys và Constraints

#### Foreign Key với ON DELETE CASCADE

```go
type Post struct {
    AuthorID uint
    Author   User `gorm:"foreignKey:AuthorID;constraint:OnDelete:CASCADE"`
}
```

**Hành vi:**
- Khi xóa user, tất cả posts của user đó sẽ tự động bị xóa
- Đảm bảo không có "orphan records"

#### Các Loại ON DELETE

- `Cascade`: Xóa records liên quan
- `Restrict`: Không cho phép xóa nếu có records liên quan
- `SetNull`: Set foreign key thành NULL
- `NoAction`: Tương tự Restrict

### 8. Migration System

#### GORM AutoMigrate

```go
// AutoMigrate tự động tạo tables, indexes, foreign keys
err := db.AutoMigrate(
    &domain.User{}, // Parent table - migrate first
    &domain.Post{}, // Child table - migrate after parent
)
```

**Lưu ý:**
- AutoMigrate sẽ tạo tables, columns, indexes mới
- AutoMigrate sẽ **KHÔNG** xóa columns để bảo vệ dữ liệu
- Thứ tự migrate quan trọng: parent tables trước, child tables sau

---

## ⚡ Tối Ưu Hóa Truy Vấn

### 1. Tránh N+1 Query Problem

**❌ Bad:**
```go
posts, _ := postRepo.GetAll(0, 10)
for _, post := range posts {
    author, _ := userRepo.GetByID(post.AuthorID) // N queries
}
```

**✅ Good:**
```go
posts, err := postRepo.GetAllWithAuthors(0, 10)
// GORM Preload tự động JOIN trong một query
```

### 2. Sử Dụng Select Thay Vì Load Tất Cả Fields

**❌ Bad:**
```go
db.Preload("Author").Find(&posts)
// Load tất cả fields của Author
```

**✅ Good:**
```go
db.Preload("Author", func(db *gorm.DB) *gorm.DB {
    return db.Select("id, username, first_name, last_name")
}).Find(&posts)
```

### 3. Pagination

Luôn sử dụng pagination cho danh sách lớn:

```go
offset := (page - 1) * limit
users, err := userRepo.GetAll(offset, limit)
```

### 4. Sử Dụng Indexes Hiệu Quả

- Index các cột thường được filter (`WHERE`)
- Index các cột thường được sắp xếp (`ORDER BY`)
- Index foreign keys để tăng tốc JOIN
- Tránh quá nhiều indexes (ảnh hưởng đến INSERT/UPDATE)

### 5. Batch Operations

**❌ Bad:**
```go
for _, userID := range userIDs {
    db.Model(&User{}).Where("id = ?", userID).Update("is_active", true)
}
```

**✅ Good:**
```go
db.Model(&User{}).Where("id IN ?", userIDs).Update("is_active", true)
```

### 6. Sử Dụng Raw SQL Cho Queries Phức Tạp

Khi queries quá phức tạp cho GORM, sử dụng Raw SQL:

```go
var results []UserWithPostCount
db.Raw(`
    SELECT u.*, COUNT(p.id) as post_count
    FROM users u
    LEFT JOIN posts p ON u.id = p.author_id
    GROUP BY u.id
    ORDER BY post_count DESC
`).Scan(&results)
```

---

## 🧪 Testing

### Chạy Tests

```bash
# Chạy tất cả tests
go test ./...

# Chạy với coverage
go test -cover ./...

# Chạy với verbose output
go test -v ./...
```

### Test Structure

```
internal/
├── repository/
│   ├── user_repository.go
│   └── user_repository_test.go
└── usecase/
    ├── user_usecase.go
    └── user_usecase_test.go
```

### Ví Dụ Test

```go
func TestCreateUser(t *testing.T) {
    mockRepo := new(MockUserRepository)
    usecase := NewUserUsecase(mockRepo)

    mockRepo.On("GetByEmail", "test@example.com").Return(nil, errors.New("not found"))
    mockRepo.On("Create", mock.AnythingOfType("*domain.User")).Return(nil)

    user, err := usecase.CreateUser("test@example.com", "testuser", "Test", "User", "password123")

    assert.NoError(t, err)
    assert.NotNil(t, user)
}
```

---

## 📖 Tài Liệu Tham Khảo

### Go
- [Go Official Documentation](https://go.dev/doc/)
- [Go Best Practices](https://golang.org/doc/effective_go)

### GORM
- [GORM Documentation](https://gorm.io/docs/)
- [GORM MySQL Guide](https://gorm.io/docs/connecting_to_the_database.html#MySQL)

### MySQL
- [MySQL Official Documentation](https://dev.mysql.com/doc/)
- [MySQL Performance Tuning](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)

### Clean Architecture
- [Clean Architecture by Robert C. Martin](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [Go Clean Architecture Example](https://github.com/bxcodec/go-clean-arch)

---

## 🎓 Kết Luận

Dự án này cung cấp một nền tảng học tập toàn diện về MySQL trong Go với Clean Architecture. Bạn đã học được:

- ✅ Clean Architecture và cách tổ chức code chuyên nghiệp
- ✅ GORM và cách làm việc với MySQL trong Go
- ✅ Thiết kế database schema với relationships
- ✅ CRUD operations với GORM
- ✅ JOIN queries và tránh N+1 problem
- ✅ Aggregate functions và GROUP BY
- ✅ Transactions để đảm bảo tính toàn vẹn
- ✅ Indexes và tối ưu hiệu năng
- ✅ Foreign keys và constraints
- ✅ Migration system với GORM
- ✅ Unit testing với Testify

**Tiếp theo bạn có thể:**
- Thêm authentication và authorization
- Implement caching với Redis
- Thêm logging và monitoring
- Deploy lên production
- Tối ưu queries phức tạp hơn

---

**Happy Coding! 🚀**

