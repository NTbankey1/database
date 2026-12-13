# 🗄️ MySQL Learning Project - Backend với Node.js & TypeScript

Dự án backend học tập toàn diện về MySQL, từ thiết kế database schema, CRUD operations, JOIN queries, aggregate functions, transactions, đến tối ưu hiệu năng.

## 📋 Mục Lục

- [Tổng Quan](#tổng-quan)
- [Tại Sao Chọn Prisma?](#tại-sao-chọn-prisma)
- [Cấu Trúc Dự Án](#cấu-trúc-dự-án)
- [Thiết Kế Database Schema](#thiết-kế-database-schema)
- [Cài Đặt và Chạy Dự Án](#cài-đặt-và-chạy-dự-án)
- [API Endpoints](#api-endpoints)
- [Các Tính Năng MySQL Được Học](#các-tính-năng-mysql-được-học)
- [Tối Ưu Hóa Truy Vấn](#tối-ưu-hóa-truy-vấn)
- [Lỗi Phổ Biến và Cách Xử Lý](#lỗi-phổ-biến-và-cách-xử-lý)
- [Testing](#testing)
- [Tài Liệu Tham Khảo](#tài-liệu-tham-khảo)

---

## 🎯 Tổng Quan

Dự án này là một hệ thống backend hoàn chỉnh để học và hiểu sâu về MySQL, bao gồm:

- ✅ **CRUD Operations** đầy đủ
- ✅ **JOIN Queries** (INNER JOIN, LEFT JOIN)
- ✅ **Aggregate Functions** (COUNT, AVG, SUM, MAX, MIN)
- ✅ **GROUP BY** và **HAVING**
- ✅ **Transactions** để đảm bảo tính toàn vẹn dữ liệu
- ✅ **Indexes** và tác động đến hiệu năng
- ✅ **Foreign Keys** và **Constraints** (ON DELETE CASCADE)
- ✅ **Migration System** với Prisma
- ✅ **Unit Tests** với Jest
- ✅ **Docker Compose** để chạy MySQL và API

---

## 🤔 Tại Sao Chọn Prisma?

### So Sánh Prisma vs Sequelize

| Tiêu Chí | Prisma | Sequelize |
|----------|--------|-----------|
| **Type Safety** | ✅ Tự động generate TypeScript types | ⚠️ Cần định nghĩa types thủ công |
| **Developer Experience** | ✅ Prisma Studio, auto-completion tốt | ⚠️ Không có GUI tool tích hợp |
| **Migration System** | ✅ Mạnh mẽ, an toàn, có version control | ✅ Tốt nhưng phức tạp hơn |
| **Performance** | ✅ Connection pooling tự động | ✅ Tốt nhưng cần config |
| **Learning Curve** | ✅ Dễ học, syntax đơn giản | ⚠️ Phức tạp hơn, nhiều concepts |
| **Raw Queries** | ✅ Hỗ trợ tốt | ✅ Hỗ trợ tốt |
| **Relations** | ✅ Dễ dàng với `include` | ⚠️ Cần hiểu về associations |

### Lý Do Chọn Prisma:

1. **Type Safety**: Prisma tự động generate TypeScript types từ schema, giảm lỗi runtime
2. **Migration System**: Prisma migrations an toàn và dễ quản lý hơn
3. **Developer Experience**: Prisma Studio giúp visualize và quản lý data dễ dàng
4. **Modern & Active**: Prisma được maintain tích cực và có community lớn
5. **Performance**: Connection pooling và query optimization tự động

---

## 📁 Cấu Trúc Dự Án

```
mysql-learning-project/
├── src/
│   ├── config/           # Cấu hình database, environment
│   │   ├── database.ts   # Prisma client setup
│   │   └── env.ts        # Environment variables
│   ├── models/           # Database models (Prisma schema)
│   ├── controllers/      # Request handlers
│   │   ├── userController.ts
│   │   └── postController.ts
│   ├── services/         # Business logic
│   │   ├── userService.ts
│   │   └── postService.ts
│   ├── routes/           # API routes
│   │   ├── userRoutes.ts
│   │   └── postRoutes.ts
│   ├── utils/            # Utilities
│   │   └── errorHandler.ts
│   ├── tests/            # Unit tests
│   │   ├── userService.test.ts
│   │   └── postService.test.ts
│   └── index.ts          # Entry point
├── prisma/
│   ├── schema.prisma     # Database schema
│   ├── migrations/       # Migration files
│   └── seed.ts           # Seed data
├── docker-compose.yml     # Docker setup
├── Dockerfile            # API Docker image
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🗄️ Thiết Kế Database Schema

### ERD (Entity Relationship Diagram)

```
┌─────────────┐         ┌─────────────┐
│    User     │         │    Post     │
├─────────────┤         ├─────────────┤
│ id (PK)     │◄────────┤ authorId(FK)│
│ email       │   1:N   │ id (PK)     │
│ username    │         │ title       │
│ firstName   │         │ content     │
│ lastName    │         │ published   │
│ password    │         │ viewCount   │
│ isActive    │         │ likeCount   │
│ createdAt   │         │ createdAt   │
│ updatedAt   │         │ updatedAt   │
└─────────────┘         └─────────────┘
```

### Mô Tả Chi Tiết

#### **Bảng `users`**

| Cột | Kiểu | Mô Tả | Constraints |
|-----|------|-------|-------------|
| `id` | INT | Primary Key | AUTO_INCREMENT, NOT NULL |
| `email` | VARCHAR(255) | Email người dùng | UNIQUE, NOT NULL |
| `username` | VARCHAR(100) | Tên đăng nhập | UNIQUE, NOT NULL |
| `firstName` | VARCHAR(100) | Tên | NOT NULL |
| `lastName` | VARCHAR(100) | Họ | NOT NULL |
| `password` | VARCHAR(255) | Mật khẩu (đã hash) | NOT NULL |
| `isActive` | BOOLEAN | Trạng thái hoạt động | DEFAULT true |
| `createdAt` | DATETIME | Thời gian tạo | DEFAULT NOW() |
| `updatedAt` | DATETIME | Thời gian cập nhật | ON UPDATE NOW() |

**Indexes:**
- `idx_user_email`: Index trên `email` để tăng tốc lookup
- `idx_user_username`: Index trên `username` để tăng tốc tìm kiếm
- `idx_user_is_active`: Index trên `isActive` để filter nhanh
- `idx_user_created_at`: Index trên `createdAt` để sắp xếp theo thời gian

#### **Bảng `posts`**

| Cột | Kiểu | Mô Tả | Constraints |
|-----|------|-------|-------------|
| `id` | INT | Primary Key | AUTO_INCREMENT, NOT NULL |
| `title` | VARCHAR(255) | Tiêu đề bài viết | NOT NULL |
| `content` | TEXT | Nội dung bài viết | NOT NULL |
| `published` | BOOLEAN | Đã xuất bản chưa | DEFAULT false |
| `viewCount` | INT | Số lượt xem | DEFAULT 0 |
| `likeCount` | INT | Số lượt thích | DEFAULT 0 |
| `authorId` | INT | Foreign Key đến User | NOT NULL, ON DELETE CASCADE |
| `createdAt` | DATETIME | Thời gian tạo | DEFAULT NOW() |
| `updatedAt` | DATETIME | Thời gian cập nhật | ON UPDATE NOW() |

**Foreign Key:**
- `authorId` → `users.id` với `ON DELETE CASCADE`
  - Khi xóa user, tất cả posts của user đó sẽ tự động bị xóa
  - Đảm bảo tính toàn vẹn dữ liệu

**Indexes:**
- `idx_post_author_id`: Index trên `authorId` để tăng tốc JOIN với User
- `idx_post_published`: Index trên `published` để filter published posts
- `idx_post_created_at`: Index trên `createdAt` để sắp xếp theo thời gian
- `idx_post_author_published`: Composite index cho truy vấn phức tạp

### Quan Hệ (Relationships)

- **User → Post**: 1-N (One-to-Many)
  - Một user có thể có nhiều posts
  - Một post chỉ thuộc về một user
  - Implemented bằng Foreign Key `authorId` trong bảng `posts`

---

## 🚀 Cài Đặt và Chạy Dự Án

### Yêu Cầu Hệ Thống

- Node.js >= 18.x
- npm hoặc yarn
- Docker và Docker Compose (khuyến nghị)
- MySQL 8.0+ (nếu không dùng Docker)

### Bước 1: Clone và Cài Đặt Dependencies

```bash
cd mysql-learning-project
npm install
```

### Bước 2: Cấu Hình Environment Variables

Tạo file `.env` từ `.env.example`:

```bash
cp .env.example .env
```

Chỉnh sửa `.env`:

```env
DATABASE_URL="mysql://mysql_user:mysql_password@localhost:3306/mysql_learning_db?schema=public"
PORT=3000
NODE_ENV=development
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

```bash
# Generate Prisma Client
npm run prisma:generate

# Chạy migrations để tạo tables
npm run prisma:migrate
```

### Bước 5: Seed Database (Tùy chọn)

```bash
npm run prisma:seed
```

### Bước 6: Chạy Server

```bash
# Development mode (với hot-reload)
npm run dev

# Production mode
npm run build
npm start
```

Server sẽ chạy tại: `http://localhost:3000`

### Bước 7: Mở Prisma Studio (Tùy chọn)

```bash
npm run prisma:studio
```

Prisma Studio sẽ mở tại: `http://localhost:5555`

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
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "firstName": "Test",
    "lastName": "User",
    "password": "password123"
  }'
```

#### Tạo Post

```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "content": "This is the content of my first post",
    "authorId": 1,
    "published": true
  }'
```

#### Lấy Posts với Authors (JOIN)

```bash
curl http://localhost:3000/api/posts/with-authors?page=1&limit=10
```

#### Thống Kê Posts (Aggregate)

```bash
curl http://localhost:3000/api/posts/stats/overview
```

---

## 📚 Các Tính Năng MySQL Được Học

### 1. CRUD Operations

#### CREATE
```typescript
// Tạo user mới
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    username: 'username',
    firstName: 'First',
    lastName: 'Last',
    password: 'hashed_password',
  },
});
```

#### READ
```typescript
// Lấy user theo ID
const user = await prisma.user.findUnique({
  where: { id: 1 },
});

// Lấy tất cả users với pagination
const users = await prisma.user.findMany({
  skip: 0,
  take: 10,
  orderBy: { createdAt: 'desc' },
});
```

#### UPDATE
```typescript
// Cập nhật user
const updatedUser = await prisma.user.update({
  where: { id: 1 },
  data: {
    firstName: 'Updated',
    isActive: false,
  },
});
```

#### DELETE
```typescript
// Xóa user (với ON DELETE CASCADE, posts sẽ tự động bị xóa)
await prisma.user.delete({
  where: { id: 1 },
});
```

### 2. JOIN Queries

#### INNER JOIN (include trong Prisma)
```typescript
// Lấy post với author info
const post = await prisma.post.findUnique({
  where: { id: 1 },
  include: {
    author: true, // JOIN với bảng users
  },
});
```

#### LEFT JOIN (include với optional)
```typescript
// Lấy user với posts (LEFT JOIN)
const user = await prisma.user.findUnique({
  where: { id: 1 },
  include: {
    posts: true, // LEFT JOIN với bảng posts
  },
});
```

#### Tránh N+1 Problem

**❌ Bad (N+1 queries):**
```typescript
const posts = await prisma.post.findMany();
// Sau đó loop và query author cho mỗi post
for (const post of posts) {
  const author = await prisma.user.findUnique({ where: { id: post.authorId } });
}
```

**✅ Good (1 query với JOIN):**
```typescript
const posts = await prisma.post.findMany({
  include: {
    author: true, // JOIN trong một query
  },
});
```

### 3. Aggregate Functions

#### COUNT
```typescript
// Đếm tổng số users
const totalUsers = await prisma.user.count();

// Đếm users active
const activeUsers = await prisma.user.count({
  where: { isActive: true },
});
```

#### AVG (Average)
```typescript
// Tính trung bình view count
const avgViews = await prisma.$queryRaw<Array<{ avgViews: number }>>`
  SELECT AVG(viewCount) as avgViews
  FROM posts
`;
```

#### SUM
```typescript
// Tính tổng views và likes
const stats = await prisma.$queryRaw<Array<{
  totalViews: bigint;
  totalLikes: bigint;
}>>`
  SELECT 
    SUM(viewCount) as totalViews,
    SUM(likeCount) as totalLikes
  FROM posts
`;
```

#### MAX / MIN
```typescript
// Tìm view count cao nhất
const maxViews = await prisma.$queryRaw<Array<{ maxViews: number }>>`
  SELECT MAX(viewCount) as maxViews
  FROM posts
`;
```

### 4. GROUP BY và HAVING

#### GROUP BY
```typescript
// Đếm số posts theo author
const postCountByAuthor = await prisma.post.groupBy({
  by: ['authorId'],
  _count: {
    id: true,
  },
});
```

#### GROUP BY với Raw Query
```typescript
// Thống kê views và likes theo author
const authorStats = await prisma.$queryRaw<Array<{
  authorId: number;
  totalViews: bigint;
  totalLikes: bigint;
}>>`
  SELECT 
    authorId,
    SUM(viewCount) as totalViews,
    SUM(likeCount) as totalLikes
  FROM posts
  GROUP BY authorId
  ORDER BY totalViews DESC
`;
```

#### HAVING
```typescript
// Lấy authors có ít nhất 5 posts
const activeAuthors = await prisma.$queryRaw<Array<{
  authorId: number;
  postCount: bigint;
}>>`
  SELECT 
    authorId,
    COUNT(*) as postCount
  FROM posts
  GROUP BY authorId
  HAVING COUNT(*) >= 5
`;
```

### 5. Transactions

Transactions đảm bảo tính toàn vẹn dữ liệu: nếu một operation fail, tất cả sẽ rollback.

```typescript
// Tạo post với transaction
const post = await prisma.$transaction(async (tx) => {
  // Kiểm tra author tồn tại
  const author = await tx.user.findUnique({
    where: { id: authorId },
  });

  if (!author) {
    throw new Error('Author not found');
  }

  // Tạo post
  const newPost = await tx.post.create({
    data: {
      title,
      content,
      authorId,
    },
  });

  // Nếu có lỗi ở đây, cả transaction sẽ rollback
  return newPost;
});
```

**Ví dụ thực tế: Transfer posts**
```typescript
// Transfer posts từ user này sang user khác
await prisma.$transaction(async (tx) => {
  // Kiểm tra cả hai users đều tồn tại
  const [fromUser, toUser] = await Promise.all([
    tx.user.findUnique({ where: { id: fromUserId } }),
    tx.user.findUnique({ where: { id: toUserId } }),
  ]);

  if (!fromUser || !toUser) {
    throw new Error('One or both users not found');
  }

  // Transfer posts
  await tx.post.updateMany({
    where: { authorId: fromUserId },
    data: { authorId: toUserId },
  });
});
```

### 6. Indexes và Performance

#### Tại Sao Cần Indexes?

Indexes giúp MySQL tìm kiếm dữ liệu nhanh hơn, tương tự như index trong sách.

**Ví dụ:**
- Không có index: MySQL phải scan toàn bộ bảng (Full Table Scan)
- Có index: MySQL sử dụng index để tìm nhanh (Index Lookup)

#### Indexes Trong Schema

```prisma
model User {
  email String @unique
  
  @@index([email], name: "idx_user_email")
  @@index([username], name: "idx_user_username")
  @@index([isActive], name: "idx_user_is_active")
}
```

#### Composite Index

```prisma
model Post {
  authorId Int
  published Boolean
  
  @@index([authorId, published], name: "idx_post_author_published")
}
```

Composite index hữu ích khi query filter theo nhiều cột:
```sql
SELECT * FROM posts WHERE authorId = 1 AND published = true;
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

**Ví dụ trong code:**
```typescript
// Sử dụng Prisma để xem query plan
const result = await prisma.$queryRaw`
  EXPLAIN SELECT * FROM users WHERE email = 'test@example.com'
`;
console.log(result);
```

### 7. Foreign Keys và Constraints

#### Foreign Key với ON DELETE CASCADE

```prisma
model Post {
  authorId Int
  author   User @relation(fields: [authorId], references: [id], onDelete: Cascade)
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

#### Tạo Migration

```bash
npm run prisma:migrate
```

Prisma sẽ:
1. Tạo migration file trong `prisma/migrations/`
2. Apply migration vào database
3. Generate Prisma Client mới

#### Rollback Migration

```bash
# Xem migration history
npx prisma migrate status

# Reset database (⚠️ Xóa tất cả data)
npx prisma migrate reset
```

---

## ⚡ Tối Ưu Hóa Truy Vấn

### 1. Tránh N+1 Query Problem

**❌ Bad:**
```typescript
// Query 1: Lấy posts
const posts = await prisma.post.findMany();

// Query 2-N: Lấy author cho mỗi post
for (const post of posts) {
  const author = await prisma.user.findUnique({ where: { id: post.authorId } });
}
// Tổng: 1 + N queries
```

**✅ Good:**
```typescript
// Chỉ 1 query với JOIN
const posts = await prisma.post.findMany({
  include: {
    author: true,
  },
});
```

### 2. Sử Dụng Select Thay Vì Include Khi Có Thể

**❌ Bad (lấy tất cả fields):**
```typescript
const posts = await prisma.post.findMany({
  include: {
    author: true, // Lấy tất cả fields của author
  },
});
```

**✅ Good (chỉ lấy fields cần thiết):**
```typescript
const posts = await prisma.post.findMany({
  include: {
    author: {
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
      },
    },
  },
});
```

### 3. Pagination

Luôn sử dụng pagination cho danh sách lớn:

```typescript
const page = 1;
const limit = 10;
const skip = (page - 1) * limit;

const posts = await prisma.post.findMany({
  skip,
  take: limit,
  orderBy: { createdAt: 'desc' },
});
```

### 4. Sử Dụng Indexes Hiệu Quả

- Index các cột thường được filter (`WHERE`)
- Index các cột thường được sắp xếp (`ORDER BY`)
- Index foreign keys để tăng tốc JOIN
- Tránh quá nhiều indexes (ảnh hưởng đến INSERT/UPDATE)

### 5. Batch Operations

**❌ Bad:**
```typescript
for (const userId of userIds) {
  await prisma.user.update({
    where: { id: userId },
    data: { isActive: true },
  });
}
```

**✅ Good:**
```typescript
await prisma.user.updateMany({
  where: { id: { in: userIds } },
  data: { isActive: true },
});
```

---

## 🐛 Lỗi Phổ Biến và Cách Xử Lý

### 1. Connection Error

**Lỗi:**
```
Error: P1001: Can't reach database server
```

**Nguyên nhân:**
- MySQL chưa chạy
- DATABASE_URL sai
- Firewall chặn port 3306

**Giải pháp:**
```bash
# Kiểm tra MySQL đang chạy
docker-compose ps

# Kiểm tra DATABASE_URL trong .env
cat .env

# Test connection
mysql -h localhost -u mysql_user -p mysql_learning_db
```

### 2. Unique Constraint Violation

**Lỗi:**
```
Error: Unique constraint failed on the fields: (`email`)
```

**Nguyên nhân:**
- Cố gắng tạo record với giá trị đã tồn tại (email, username)

**Giải pháp:**
```typescript
// Kiểm tra trước khi tạo
const existingUser = await prisma.user.findFirst({
  where: { email: newEmail },
});

if (existingUser) {
  throw new Error('Email already exists');
}
```

### 3. Foreign Key Constraint Violation

**Lỗi:**
```
Error: Foreign key constraint failed on the field: `authorId`
```

**Nguyên nhân:**
- Cố gắng tạo post với `authorId` không tồn tại

**Giải pháp:**
```typescript
// Kiểm tra author tồn tại trước
const author = await prisma.user.findUnique({
  where: { id: authorId },
});

if (!author) {
  throw new Error('Author not found');
}
```

### 4. Transaction Deadlock

**Lỗi:**
```
Error: Deadlock found when trying to get lock
```

**Nguyên nhân:**
- Nhiều transactions cố gắng lock cùng rows

**Giải pháp:**
- Retry logic với exponential backoff
- Giảm thời gian transaction
- Sắp xếp thứ tự lock (luôn lock theo cùng một thứ tự)

### 5. Connection Pool Exhausted

**Lỗi:**
```
Error: Can't reach database server at `localhost:3306`
```

**Nguyên nhân:**
- Quá nhiều connections mở cùng lúc
- Không đóng connections sau khi dùng

**Giải pháp:**
```typescript
// Prisma tự động quản lý connection pool
// Nhưng nên disconnect khi shutdown app
process.on('SIGTERM', async () => {
  await prisma.$disconnect();
});
```

### 6. Migration Failed

**Lỗi:**
```
Error: Migration failed
```

**Nguyên nhân:**
- Schema conflict
- Data không tương thích với migration mới

**Giải pháp:**
```bash
# Xem migration status
npx prisma migrate status

# Reset và chạy lại (⚠️ Xóa data)
npx prisma migrate reset

# Hoặc tạo migration mới để fix
npx prisma migrate dev --name fix_migration
```

---

## 🧪 Testing

### Chạy Tests

```bash
# Chạy tất cả tests
npm test

# Chạy với watch mode
npm run test:watch

# Chạy với coverage
npm run test:coverage
```

### Test Structure

```
src/tests/
├── userService.test.ts    # Tests cho UserService
└── postService.test.ts     # Tests cho PostService
```

### Ví Dụ Test

```typescript
describe('UserService', () => {
  it('should create a new user successfully', async () => {
    const userData = {
      email: 'test@example.com',
      username: 'testuser',
      firstName: 'Test',
      lastName: 'User',
      password: 'password123',
    };

    const user = await userService.createUser(userData);

    expect(user).toHaveProperty('id');
    expect(user.email).toBe(userData.email);
  });
});
```

---

## 📖 Tài Liệu Tham Khảo

### MySQL
- [MySQL Official Documentation](https://dev.mysql.com/doc/)
- [MySQL Performance Tuning](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)

### Prisma
- [Prisma Documentation](https://www.prisma.io/docs)
- [Prisma MySQL Guide](https://www.prisma.io/docs/concepts/database-connectors/mysql)

### Node.js & TypeScript
- [Node.js Documentation](https://nodejs.org/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

### Best Practices
- [Database Design Best Practices](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [SQL Performance Best Practices](https://use-the-index-luke.com/)

---

## 🎓 Kết Luận

Dự án này cung cấp một nền tảng học tập toàn diện về MySQL trong môi trường backend thực tế. Bạn đã học được:

- ✅ Thiết kế database schema với relationships
- ✅ CRUD operations với Prisma
- ✅ JOIN queries và tránh N+1 problem
- ✅ Aggregate functions và GROUP BY
- ✅ Transactions để đảm bảo tính toàn vẹn
- ✅ Indexes và tối ưu hiệu năng
- ✅ Foreign keys và constraints
- ✅ Migration system
- ✅ Unit testing

**Tiếp theo bạn có thể:**
- Thêm authentication và authorization
- Implement caching với Redis
- Thêm logging và monitoring
- Deploy lên production
- Tối ưu queries phức tạp hơn

---

**Happy Coding! 🚀**

