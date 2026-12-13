# 🚀 Quick Start Guide

Hướng dẫn nhanh để chạy dự án MySQL Go Learning Project.

## Bước 1: Cài Đặt Dependencies

```bash
go mod download
```

## Bước 2: Tạo File .env

Tạo file `.env` trong thư mục gốc với nội dung:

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

## Bước 3: Chạy MySQL với Docker

```bash
docker-compose up -d mysql
```

Đợi vài giây để MySQL khởi động hoàn toàn.

## Bước 4: Chạy Server

```bash
go run cmd/api/main.go
```

Server sẽ chạy tại: `http://localhost:8080`

Migrations sẽ tự động chạy khi server start (GORM AutoMigrate).

## Bước 5: Test API

### Tạo User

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

### Tạo Post

```bash
curl -X POST http://localhost:8080/api/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "content": "This is my first post content",
    "author_id": 1,
    "published": true
  }'
```

### Lấy Posts với Authors (JOIN)

```bash
curl http://localhost:8080/api/posts/with-authors?page=1&limit=10
```

### Thống Kê Posts (Aggregate)

```bash
curl http://localhost:8080/api/posts/stats/overview
```

## Chạy Tests

```bash
go test ./...
```

## Chạy với Docker Compose (Tùy chọn)

```bash
# Build và chạy cả MySQL và API
docker-compose up --build

# Chạy ở background
docker-compose up -d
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
# Xóa và tạo lại database
docker-compose down -v
docker-compose up -d mysql
# Server sẽ tự động chạy migrations khi start
```

### Port đã được sử dụng

Thay đổi PORT trong `.env` hoặc dừng service đang sử dụng port 8080.

---

Xem [README.md](./README.md) để biết thêm chi tiết!

