# 🐘 PostgreSQL Learning Project

Dự án học tập PostgreSQL với TypeScript, Prisma và Express.

## 🎯 Mục Đích

Học các tính năng nâng cao của PostgreSQL:
- JSON/JSONB support
- Array fields
- Full-text search
- Advanced indexes (GIN, GiST)
- CTE (Common Table Expressions)
- Window functions
- Materialized views

## 🚀 Cài Đặt

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env

# Setup database
# Tạo PostgreSQL database và cập nhật DATABASE_URL trong .env
createdb postgresql_learning

# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed data (optional)
npm run prisma:seed

# Start development server
npm run dev
```

## 📚 PostgreSQL Features Được Sử Dụng

### 1. JSON/JSONB Fields
- `metadata` field trong User và Post models
- `socialLinks` trong UserProfile

### 2. Array Fields
- `tags` field trong User và Post models
- GIN index cho array search

### 3. Advanced Indexes
- GIN indexes cho full-text search
- Composite indexes

### 4. Relationships
- One-to-Many: User → Posts, User → Comments
- One-to-One: User → UserProfile

## 🔗 API Endpoints

- `GET /` - API information
- `GET /health` - Health check
- `GET /api/users` - Get all users
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `GET /api/posts` - Get all posts
- `POST /api/posts` - Create post
- `GET /api/posts/:id` - Get post by ID
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post

## 📖 Tài Liệu

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Prisma PostgreSQL Guide](https://www.prisma.io/docs/concepts/database-connectors/postgresql)

