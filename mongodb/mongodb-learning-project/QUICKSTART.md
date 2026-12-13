# Quick Start Guide

Hướng dẫn nhanh để bắt đầu với dự án MongoDB Learning.

## Bước 1: Cài đặt Dependencies

```bash
npm install
```

## Bước 2: Cấu hình Environment

```bash
cp src/config/env.example .env
```

Chỉnh sửa `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/mongodb_learning
```

## Bước 3: Khởi động MongoDB

**Với Docker (Khuyến nghị):**
```bash
docker-compose up -d
```

**Hoặc MongoDB Local:**
```bash
mongod
```

## Bước 4: Chạy Ứng dụng

```bash
npm run dev
```

Server sẽ chạy tại `http://localhost:3000`

## Bước 5: Test API

### Tạo User

```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Tạo Post

```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "content": "This is a test post with more than 50 characters to pass validation",
    "author": "USER_ID_FROM_PREVIOUS_RESPONSE"
  }'
```

### Lấy Posts với Aggregation

```bash
curl http://localhost:3000/api/analytics/post-statistics
```

## Chạy Tests

```bash
npm test
```

## Xem MongoDB Data

Truy cập Mongo Express tại: `http://localhost:8081`
- Username: `admin`
- Password: `admin`

## Các Ví Dụ Học Tập

1. **Schema Design**: Xem `src/models/User.ts` và `src/models/Post.ts`
2. **Indexes**: Kiểm tra các indexes được định nghĩa trong models
3. **Aggregation**: Xem `src/services/aggregationService.ts`
4. **Transactions**: Xem `src/services/transactionService.ts`
5. **Populate**: Xem `src/services/postService.ts` - method `getAllPosts()`

## Next Steps

Đọc `README.md` để hiểu chi tiết về:
- Thiết kế schema
- Tối ưu hiệu suất
- Các lỗi thường gặp
- Best practices

