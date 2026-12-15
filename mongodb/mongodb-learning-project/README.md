# MongoDB Learning Project - Dự án Học Tập MongoDB Toàn Diện

Dự án học tập MongoDB đầy đủ với TypeScript, Mongoose, và các tính năng nâng cao như aggregation pipelines, transactions, indexes, và schema validation.

## 📋 Mục Lục

- [Tổng Quan](#tổng-quan)
- [Yêu Cầu Hệ Thống](#yêu-cầu-hệ-thống)
- [Cài Đặt](#cài-đặt)
- [Cấu Trúc Dự Án](#cấu-trúc-dự-án)
- [Tính Năng](#tính-năng)
- [API Endpoints](#api-endpoints)
- [MongoDB Concepts](#mongodb-concepts)
- [Hướng Dẫn Chi Tiết](#hướng-dẫn-chi-tiết)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## 🎯 Tổng Quan

Dự án này được thiết kế để giúp bạn hiểu sâu về MongoDB từ cấp độ cơ bản đến nâng cao:

- ✅ **Schema Design**: Thiết kế schema với validation, virtuals, và relationships
- ✅ **Indexes**: Tối ưu hiệu suất với single và compound indexes
- ✅ **Aggregation Pipelines**: Từ cơ bản đến nâng cao với các ví dụ thực tế
- ✅ **Transactions**: Quản lý transactions với ACID properties
- ✅ **CRUD Operations**: Đầy đủ Create, Read, Update, Delete
- ✅ **Populate**: Join documents từ collections khác
- ✅ **TypeScript**: Type-safe code với Mongoose và TypeScript
- ✅ **Testing**: Unit tests với Jest và MongoDB Memory Server

## 📦 Yêu Cầu Hệ Thống

- **Node.js**: >= 18.0.0
- **MongoDB**: >= 6.0 (hoặc sử dụng Docker)
- **npm** hoặc **yarn**
- **Docker** và **Docker Compose** (tùy chọn, để chạy MongoDB)

## 🚀 Cài Đặt

### 1. Clone hoặc tải dự án

```bash
cd mongodb/mongodb-learning-project
```

### 2. Cài đặt dependencies

```bash
npm install
```

### 3. Cấu hình Environment Variables

Tạo file `.env` từ template:

```bash
cp src/config/env.example .env
```

Chỉnh sửa `.env` với thông tin MongoDB của bạn:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/mongodb_learning
```

### 4. Khởi động MongoDB

**Option 1: Sử dụng Docker Compose (Khuyến nghị)**

```bash
docker-compose up -d
```

MongoDB sẽ chạy tại `localhost:27017`
Mongo Express (Web UI) sẽ chạy tại `http://localhost:8081`

**Option 2: Cài đặt MongoDB Local**

- Windows: Tải từ [MongoDB Download Center](https://www.mongodb.com/try/download/community)
- macOS: `brew install mongodb-community`
- Linux: `sudo apt-get install mongodb`

Sau đó khởi động MongoDB:
```bash
mongod
```

**Option 3: Sử dụng MongoDB Atlas (Cloud)**

1. Tạo tài khoản tại [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Tạo cluster và lấy connection string
3. Cập nhật `MONGODB_URI` trong `.env`

### 5. Chạy ứng dụng

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

Server sẽ chạy tại `http://localhost:3000`

## 📁 Cấu Trúc Dự Án

```
mongodb-learning-project/
├── src/
│   ├── config/              # Cấu hình ứng dụng
│   │   ├── config.ts        # Load environment variables
│   │   ├── db.ts            # MongoDB connection với Mongoose
│   │   └── env.example      # Template cho .env
│   ├── models/              # Mongoose schemas và models
│   │   ├── User.ts          # User model với validation
│   │   ├── Post.ts          # Post model với relationships
│   │   └── index.ts         # Export tất cả models
│   ├── services/            # Business logic layer
│   │   ├── userService.ts   # User CRUD operations
│   │   ├── postService.ts   # Post CRUD operations
│   │   ├── aggregationService.ts  # Aggregation examples
│   │   ├── transactionService.ts  # Transaction examples
│   │   └── __tests__/       # Unit tests
│   ├── controllers/         # HTTP request handlers
│   │   ├── userController.ts
│   │   ├── postController.ts
│   │   └── aggregationController.ts
│   ├── routes/              # Express routes
│   │   ├── userRoutes.ts
│   │   ├── postRoutes.ts
│   │   ├── aggregationRoutes.ts
│   │   └── transactionRoutes.ts
│   ├── middleware/          # Express middleware
│   │   └── errorHandler.ts  # Error handling
│   └── index.ts             # Application entry point
├── tests/                   # Integration tests (nếu có)
├── docker-compose.yml       # Docker setup cho MongoDB
├── jest.config.js           # Jest configuration
├── tsconfig.json            # TypeScript configuration
├── package.json
└── README.md
```

## ✨ Tính Năng

### 1. Schema Design với Validation

**User Schema** (`src/models/User.ts`):
- Required fields với custom error messages
- Email validation với regex
- Unique constraints cho email và username
- Min/max length validation
- Custom validators

**Post Schema** (`src/models/Post.ts`):
- Reference đến User (One-to-Many relationship)
- Array validation (tags)
- Default values
- Timestamps tự động

### 2. Indexes

**Single Field Indexes:**
- `email`: Tìm kiếm nhanh theo email
- `username`: Tìm kiếm nhanh theo username
- `isActive`: Filter nhanh users đang active

**Compound Indexes:**
- `{ email: 1, isActive: 1 }`: Tối ưu queries filter theo cả email và isActive
- `{ author: 1, isPublished: 1 }`: Tối ưu queries lấy posts của author đã publish

**Text Indexes:**
- Full-text search trong `firstName` và `lastName`
- Full-text search trong `title` và `content`

### 3. Virtuals

- `fullName`: Tính toán từ `firstName` và `lastName`
- `excerpt`: Tạo excerpt từ content (150 ký tự đầu)
- `readingTime`: Tính toán thời gian đọc dựa trên số từ

### 4. Aggregation Pipelines

Xem chi tiết trong `src/services/aggregationService.ts`:

- **Cơ bản**: Đếm posts theo author
- **Lookup**: Join với User collection
- **Facet**: Phân tích đa chiều
- **Date Operations**: Phân tích theo thời gian
- **Conditional Logic**: Phân loại theo điều kiện

### 5. Transactions

Xem chi tiết trong `src/services/transactionService.ts`:

- Tạo user và post đầu tiên trong transaction
- Xóa user và tất cả posts trong transaction
- Transfer likes giữa posts
- Retry logic cho transactions

**Lưu ý**: Transactions yêu cầu MongoDB Replica Set hoặc Sharded Cluster.

### 6. Populate

Sử dụng `populate()` để join documents:

```typescript
const posts = await Post.find().populate('author', 'username firstName lastName');
```

## 📡 API Endpoints

### Users

- `POST /api/users` - Tạo user mới
- `GET /api/users` - Lấy danh sách users (với pagination)
- `GET /api/users/:id` - Lấy user theo ID
- `GET /api/users/username/:username` - Lấy user theo username
- `GET /api/users/search?q=term` - Tìm kiếm users
- `PUT /api/users/:id` - Cập nhật user
- `DELETE /api/users/:id` - Xóa user (soft delete)

### Posts

- `POST /api/posts` - Tạo post mới
- `GET /api/posts` - Lấy danh sách posts (với pagination)
- `GET /api/posts/:id` - Lấy post theo ID (tự động tăng views)
- `GET /api/posts/author/:authorId` - Lấy posts theo author
- `GET /api/posts/popular` - Lấy posts phổ biến nhất
- `GET /api/posts/search?q=term` - Tìm kiếm posts
- `PUT /api/posts/:id` - Cập nhật post
- `DELETE /api/posts/:id` - Xóa post

### Analytics (Aggregation)

- `GET /api/analytics/posts-by-author` - Đếm posts theo author
- `GET /api/analytics/posts-with-authors` - Posts với author details
- `GET /api/analytics/post-statistics` - Thống kê tổng quan
- `GET /api/analytics/post-analytics` - Phân tích đa chiều
- `GET /api/analytics/posts-by-popularity` - Phân loại theo độ phổ biến
- `GET /api/analytics/posts-by-time-range?days=30` - Phân tích theo thời gian

### Transactions

- `POST /api/transactions/user-with-post` - Tạo user và post trong transaction
- `DELETE /api/transactions/user-and-posts/:userId` - Xóa user và posts trong transaction
- `POST /api/transactions/transfer-likes` - Transfer likes giữa posts

### Health Check

- `GET /health` - Kiểm tra trạng thái server và database

## 📚 MongoDB Concepts

### 1. Thiết Kế Schema trong MongoDB

#### Embedded vs Referenced

**Embedded (Nested Documents):**
- Sử dụng khi: Dữ liệu nhỏ, ít thay đổi, thường được truy xuất cùng nhau
- Ví dụ: Address trong User

**Referenced (ObjectId References):**
- Sử dụng khi: Dữ liệu lớn, thay đổi thường xuyên, có thể được truy xuất độc lập
- Ví dụ: Post reference đến User

#### Schema Design Best Practices

1. **Denormalization**: Lưu trữ dữ liệu được truy xuất thường xuyên để giảm số lần query
2. **Indexes**: Tạo indexes cho các trường được query thường xuyên
3. **Validation**: Sử dụng schema validation để đảm bảo data integrity
4. **Sharding**: Thiết kế schema với sharding key trong đầu (cho scale lớn)

### 2. Tối Ưu Hiệu Suất Truy Vấn

#### 1. Sử dụng Indexes

```typescript
// Tạo index
userSchema.index({ email: 1, isActive: 1 });

// Kiểm tra index usage
db.users.find({ email: 'test@example.com', isActive: true }).explain('executionStats');
```

#### 2. Projection - Chỉ lấy các trường cần thiết

```typescript
// ❌ Không tốt: Lấy tất cả fields
const users = await User.find();

// ✅ Tốt: Chỉ lấy các fields cần thiết
const users = await User.find().select('username email firstName');
```

#### 3. Limit và Skip - Pagination

```typescript
// ✅ Sử dụng limit và skip cho pagination
const users = await User.find()
  .skip((page - 1) * limit)
  .limit(limit);
```

#### 4. Lean Queries - Trả về plain objects

```typescript
// ✅ Nhanh hơn: Trả về plain object thay vì Mongoose document
const users = await User.find().lean();
```

#### 5. Batch Operations

```typescript
// ✅ Tốt: Insert nhiều documents cùng lúc
await User.insertMany([user1, user2, user3]);

// ❌ Không tốt: Insert từng cái một
for (const user of users) {
  await User.create(user);
}
```

#### 6. Aggregation thay vì Multiple Queries

```typescript
// ❌ Không tốt: Nhiều queries
const posts = await Post.find({ author: userId });
const user = await User.findById(userId);

// ✅ Tốt: Sử dụng aggregation với $lookup
const result = await Post.aggregate([
  { $match: { author: userId } },
  { $lookup: { from: 'users', localField: 'author', foreignField: '_id', as: 'author' } }
]);
```

### 3. Các Lỗi Thường Gặp và Cách Xử Lý

#### 1. Duplicate Key Error (E11000)

**Lỗi:**
```
E11000 duplicate key error collection: users index: email_1 dup key: { email: "test@example.com" }
```

**Nguyên nhân:** Cố gắng tạo document với giá trị unique đã tồn tại

**Giải pháp:**
```typescript
try {
  await User.create(userData);
} catch (error: any) {
  if (error.code === 11000) {
    // Xử lý duplicate key
    throw new Error('Email đã tồn tại');
  }
  throw error;
}
```

#### 2. Cast Error

**Lỗi:**
```
CastError: Cast to ObjectId failed for value "invalid-id"
```

**Nguyên nhân:** ID không hợp lệ

**Giải pháp:**
```typescript
import { Types } from 'mongoose';

if (!Types.ObjectId.isValid(id)) {
  throw new Error('ID không hợp lệ');
}
```

#### 3. Validation Error

**Lỗi:**
```
ValidationError: User validation failed: email: Path `email` is required.
```

**Nguyên nhân:** Thiếu required fields hoặc không pass validation

**Giải pháp:**
```typescript
try {
  await User.create(userData);
} catch (error: any) {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((e: any) => e.message);
    throw new Error(messages.join(', '));
  }
  throw error;
}
```

#### 4. Connection Timeout

**Lỗi:**
```
MongoServerSelectionError: connection timed out
```

**Nguyên nhân:** Không thể kết nối đến MongoDB

**Giải pháp:**
- Kiểm tra MongoDB đang chạy
- Kiểm tra connection string
- Kiểm tra firewall/network
- Tăng `serverSelectionTimeoutMS` trong connection options

#### 5. Transaction Not Supported

**Lỗi:**
```
Transactions are not supported on this deployment
```

**Nguyên nhân:** MongoDB không chạy ở chế độ Replica Set

**Giải pháp:**
- Sử dụng MongoDB Atlas (đã có replica set)
- Hoặc setup replica set local:
```bash
mongod --replSet rs0 --port 27017
mongosh
rs.initiate()
```

#### 6. Index Build Failed

**Lỗi:**
```
Index build failed: duplicate key
```

**Nguyên nhân:** Đã có documents với giá trị duplicate khi tạo unique index

**Giải pháp:**
```typescript
// Xóa documents duplicate trước
await User.deleteMany({ email: { $exists: true } });
// Sau đó tạo index
await User.collection.createIndex({ email: 1 }, { unique: true });
```

## 🧪 Testing

### Chạy Tests

```bash
# Chạy tất cả tests
npm test

# Chạy tests với watch mode
npm run test:watch

# Chạy tests với coverage
npm run test:coverage
```

### Test Structure

Tests sử dụng **MongoDB Memory Server** để tạo MongoDB instance trong memory, không cần MongoDB thật.

```typescript
import { MongoMemoryServer } from 'mongodb-memory-server';

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});
```

## 🔧 Troubleshooting

### MongoDB không kết nối được

1. Kiểm tra MongoDB đang chạy:
```bash
# Windows
net start MongoDB

# macOS/Linux
sudo systemctl status mongod
```

2. Kiểm tra connection string trong `.env`

3. Kiểm tra port 27017 có bị block không

### TypeScript errors

```bash
# Xóa và rebuild
rm -rf dist node_modules
npm install
npm run build
```

### Tests fail

1. Đảm bảo đã cài đặt `mongodb-memory-server`
2. Kiểm tra Node.js version >= 18

## 📖 Tài Liệu Tham Khảo

- [MongoDB Official Documentation](https://docs.mongodb.com/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [MongoDB University](https://university.mongodb.com/)
- [MongoDB Best Practices](https://docs.mongodb.com/manual/administration/production-notes/)

## 🤝 Đóng Góp

Dự án này được tạo cho mục đích học tập. Bạn có thể:
- Fork và tùy chỉnh theo nhu cầu
- Thêm các tính năng mới
- Cải thiện documentation
- Báo cáo bugs

## 📝 License

MIT License - Tự do sử dụng cho mục đích học tập và thương mại.

---

**Happy Learning! 🚀**

Nếu có câu hỏi hoặc gặp vấn đề, hãy xem phần Troubleshooting hoặc tạo issue trên GitHub.

