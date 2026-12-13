# 🚀 Quick Start Guide

Hướng dẫn nhanh để chạy dự án MySQL Learning Project.

## Bước 1: Cài Đặt Dependencies

```bash
npm install
```

## Bước 2: Tạo File .env

Tạo file `.env` trong thư mục gốc với nội dung:

```env
DATABASE_URL="mysql://mysql_user:mysql_password@localhost:3306/mysql_learning_db?schema=public"
PORT=3000
NODE_ENV=development
```

## Bước 3: Chạy MySQL với Docker

```bash
docker-compose up -d mysql
```

Đợi vài giây để MySQL khởi động hoàn toàn.

## Bước 4: Chạy Migrations

```bash
# Generate Prisma Client
npm run prisma:generate

# Chạy migrations
npm run prisma:migrate
```

## Bước 5: Seed Database (Tùy chọn)

```bash
npm run prisma:seed
```

## Bước 6: Chạy Server

```bash
npm run dev
```

Server sẽ chạy tại: `http://localhost:3000`

## Bước 7: Test API

### Tạo User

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

### Tạo Post

```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "content": "This is my first post content",
    "authorId": 1,
    "published": true
  }'
```

### Lấy Posts với Authors (JOIN)

```bash
curl http://localhost:3000/api/posts/with-authors
```

### Thống Kê Posts (Aggregate)

```bash
curl http://localhost:3000/api/posts/stats/overview
```

## Mở Prisma Studio

```bash
npm run prisma:studio
```

Mở trình duyệt tại: `http://localhost:5555`

## Chạy Tests

```bash
npm test
```

## Troubleshooting

### MySQL không kết nối được

1. Kiểm tra MySQL đang chạy:
   ```bash
   docker-compose ps
   ```

2. Kiểm tra logs:
   ```bash
   docker-compose logs mysql
   ```

3. Kiểm tra DATABASE_URL trong `.env`

### Migration failed

```bash
# Reset database (⚠️ Xóa tất cả data)
npx prisma migrate reset

# Hoặc xóa và tạo lại
docker-compose down -v
docker-compose up -d mysql
npm run prisma:migrate
```

---

Xem [README.md](./README.md) để biết thêm chi tiết!

