# 🔴 Redis Learning Project

Dự án học tập Redis với TypeScript và Express.

## 🎯 Mục Đích

Học các tính năng của Redis:
- String operations
- JSON caching
- Counters và rate limiting
- Hashes
- Lists
- Sets
- Sorted Sets (Leaderboards)
- Pub/Sub

## 🚀 Cài Đặt

```bash
# Install dependencies
npm install

# Configure environment (tuỳ chọn — mặc định kết nối localhost:6379)
cp .env.example .env

# Start Redis server (nếu chưa có)
# Docker: docker run -d -p 6379:6379 redis:alpine
# Hoặc cài đặt Redis locally

# Start development server
npm run dev
```

## 📚 Redis Use Cases

### 1. Caching
- Cache database queries
- Cache API responses
- Reduce database load

### 2. Session Storage
- Store user sessions
- Fast session lookup

### 3. Rate Limiting
- Limit API requests per user
- Prevent abuse

### 4. Real-time Features
- Leaderboards
- Real-time counters
- Pub/Sub messaging

## 🔗 API Endpoints

- `POST /api/cache/set` - Set key-value
- `GET /api/cache/get/:key` - Get value
- `DELETE /api/cache/delete/:key` - Delete key
- `POST /api/cache/json/set` - Set JSON value
- `GET /api/cache/json/get/:key` - Get JSON value
- `POST /api/cache/counter/increment/:key` - Increment counter
- `POST /api/cache/hash/set` - Set hash field
- `GET /api/cache/hash/get/:key/:field` - Get hash field
- `GET /api/cache/leaderboard/:key` - Get leaderboard

## 📖 Tài Liệu

- [Redis Documentation](https://redis.io/docs/)
- [ioredis Documentation](https://github.com/redis/ioredis)

