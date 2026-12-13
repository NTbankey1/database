# 📊 Phân Tích Sâu Các Dự Án Database

## 📋 Mục Lục
1. [Tổng Quan](#tổng-quan)
2. [Dự Án 1: MySQL với Go + GORM](#dự-án-1-mysql-với-go--gorm)
3. [Dự Án 2: MySQL với TypeScript + Prisma](#dự-án-2-mysql-với-typescript--prisma)
4. [Dự Án 3: MongoDB với TypeScript + Mongoose](#dự-án-3-mongodb-với-typescript--mongoose)
5. [So Sánh và Đánh Giá](#so-sánh-và-đánh-giá)
6. [Best Practices Được Áp Dụng](#best-practices-được-áp-dụng)
7. [Điểm Học Tập Quan Trọng](#điểm-học-tập-quan-trọng)

---

## 🎯 Tổng Quan

Thư mục `02-database` chứa **3 dự án học tập** về database integration, mỗi dự án tập trung vào một stack công nghệ khác nhau:

| Dự Án | Database | Language | ORM/ODM | Framework |
|-------|----------|----------|---------|-----------|
| **mysql-go** | MySQL | Go | GORM | Gin |
| **mysql-typescript** | MySQL | TypeScript | Prisma | Express |
| **mongodb** | MongoDB | TypeScript | Mongoose | Express |

**Mục tiêu chung**: Học các patterns và best practices cho việc tích hợp database vào ứng dụng backend.

---

## 🚀 Dự Án 1: MySQL với Go + GORM

### 📁 Cấu Trúc Dự Án

```
mysql-go/
├── cmd/api/main.go              # Entry point
├── internal/
│   ├── config/                  # Configuration management
│   ├── database/                # Database connection & migration
│   ├── domain/                  # Domain entities & interfaces
│   ├── repository/              # Data access layer
│   ├── usecase/                 # Business logic layer
│   ├── handler/                 # HTTP handlers
│   └── router/                  # Route definitions
└── go.mod                       # Dependencies
```

### 🏗️ Kiến Trúc: Clean Architecture / Layered Architecture

Dự án này áp dụng **Clean Architecture** với các lớp rõ ràng:

```
┌─────────────────────────────────────┐
│         Handler Layer               │  ← HTTP Request/Response
│    (HTTP handlers, DTOs)            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         Usecase Layer               │  ← Business Logic
│    (Business rules, validation)     │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│       Repository Layer              │  ← Data Access
│    (Database operations)            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         Domain Layer                │  ← Entities & Interfaces
│    (Models, Repository interfaces)  │
└─────────────────────────────────────┘
```

### 🔑 Điểm Nổi Bật

#### 1. **Domain-Driven Design (DDD)**
- **Domain entities** (`User`, `Post`) được định nghĩa trong `internal/domain/`
- **Repository interfaces** được định nghĩa trong domain layer (dependency inversion)
- Domain layer **không phụ thuộc** vào database implementation

```go
// Domain layer định nghĩa interface
type UserRepository interface {
    Create(user *User) error
    GetByID(id uint) (*User, error)
    // ...
}

// Repository layer implement interface
type userRepository struct {
    db *gorm.DB
}
```

#### 2. **GORM Features Được Sử Dụng**

**a) Auto Migration:**
```go
DB.AutoMigrate(
    &domain.User{}, // Parent table - migrate first
    &domain.Post{}, // Child table - migrate after parent
)
```

**b) Relationships:**
- **One-to-Many**: User → Posts
- **Foreign Key Constraints**: `OnDelete:CASCADE`
- **Preload** để tránh N+1 problem:
```go
r.db.Preload("Posts", func(db *gorm.DB) *gorm.DB {
    return db.Order("created_at DESC")
}).First(&user, userID)
```

**c) Indexes:**
```go
Email     string `gorm:"uniqueIndex:idx_user_email;type:varchar(255);not null"`
IsActive  bool   `gorm:"default:true;index:idx_user_is_active"`
```

**d) Raw SQL cho Complex Queries:**
```go
r.db.Raw(`
    SELECT u.*, COUNT(p.id) as post_count
    FROM users u
    LEFT JOIN posts p ON u.id = p.author_id
    GROUP BY u.id
    ORDER BY post_count DESC
`).Scan(&results)
```

#### 3. **Connection Pooling**
```go
sqlDB.SetMaxOpenConns(25)        // Max connections
sqlDB.SetMaxIdleConns(5)         // Idle connections
sqlDB.SetConnMaxLifetime(5 * time.Minute) // Connection lifetime
```

#### 4. **Error Handling & Validation**
- Business logic validation trong usecase layer
- HTTP error handling trong handler layer
- Structured logging với `logrus`

#### 5. **Graceful Shutdown**
```go
quit := make(chan os.Signal, 1)
signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
<-quit

ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
srv.Shutdown(ctx)
```

### 📚 Concepts Được Học

✅ **Clean Architecture** - Tách biệt các layers  
✅ **Repository Pattern** - Abstraction cho data access  
✅ **Dependency Injection** - Inject dependencies qua constructors  
✅ **GORM** - ORM cho Go  
✅ **Database Indexing** - Tối ưu queries  
✅ **Connection Pooling** - Quản lý database connections  
✅ **Migrations** - Auto migration với GORM  
✅ **Relationships** - One-to-Many, Foreign Keys  
✅ **Raw SQL** - Cho complex queries  
✅ **N+1 Problem** - Giải quyết bằng Preload  

---

## 🚀 Dự Án 2: MySQL với TypeScript + Prisma

### 📁 Cấu Trúc Dự Án

```
mysql-typescript/
├── src/
│   ├── config/                  # Database & environment config
│   ├── services/                # Business logic layer
│   ├── controllers/             # Request handlers
│   ├── routes/                  # Route definitions
│   ├── utils/                   # Utilities (error handler)
│   └── index.ts                 # Entry point
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── seed.ts                  # Seed data
└── package.json
```

### 🏗️ Kiến Trúc: MVC Pattern

```
┌─────────────────────────────────────┐
│         Routes Layer                │  ← Route definitions
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│      Controllers Layer              │  ← Request/Response handling
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│       Services Layer                │  ← Business logic
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│      Prisma Client                 │  ← Database access
└─────────────────────────────────────┘
```

### 🔑 Điểm Nổi Bật

#### 1. **Prisma ORM**

**a) Type-Safe Database Access:**
- Prisma tự động generate TypeScript types từ schema
- Compile-time type checking
- IntelliSense support tốt

**b) Schema Definition:**
```prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique @db.VarChar(255)
  username  String   @unique @db.VarChar(100)
  posts     Post[]   // One-to-Many relationship
  @@index([email], name: "idx_user_email")
  @@map("users")
}
```

**c) Migrations:**
```bash
prisma migrate dev  # Create & apply migration
prisma studio       # GUI để xem/edit data
```

**d) Singleton Pattern cho Prisma Client:**
```typescript
// Tránh tạo quá nhiều connections trong development
if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient();
  }
  prisma = global.__prisma;
}
```

#### 2. **Prisma Query Features**

**a) Include (JOIN):**
```typescript
prisma.user.findUnique({
  where: { id: userId },
  include: {
    posts: {
      orderBy: { createdAt: 'desc' }
    }
  }
})
```

**b) Raw Queries:**
```typescript
const users = await prisma.$queryRaw<Array<User & { postCount: bigint }>>`
  SELECT u.*, COUNT(p.id) as postCount
  FROM users u
  LEFT JOIN posts p ON u.id = p.authorId
  GROUP BY u.id
  ORDER BY postCount DESC
`;
```

**c) Aggregations:**
```typescript
const total = await prisma.user.count();
const active = await prisma.user.count({
  where: { isActive: true }
});
```

#### 3. **Service Layer Pattern**
- Business logic được tách riêng trong `services/`
- Controllers chỉ xử lý HTTP request/response
- Services có thể được reuse và test dễ dàng

#### 4. **Error Handling**
- Centralized error handler middleware
- Custom error types
- Consistent error responses

### 📚 Concepts Được Học

✅ **Prisma ORM** - Type-safe database toolkit  
✅ **Schema Migrations** - Version control cho database  
✅ **Type Safety** - TypeScript + Prisma types  
✅ **Singleton Pattern** - Quản lý Prisma Client instance  
✅ **Service Layer** - Tách business logic  
✅ **Raw Queries** - Cho complex SQL  
✅ **Connection Pooling** - Tự động bởi Prisma  
✅ **Prisma Studio** - GUI tool  

---

## 🚀 Dự Án 3: MongoDB với TypeScript + Mongoose

### 📁 Cấu Trúc Dự Án

```
mongodb-learning-project/
├── src/
│   ├── config/                  # Database & app config
│   ├── models/                  # Mongoose schemas
│   ├── services/                # Business logic
│   ├── controllers/             # Request handlers
│   ├── routes/                  # Route definitions
│   ├── middleware/              # Error handling
│   └── index.ts                 # Entry point
└── package.json
```

### 🏗️ Kiến Trúc: MVC Pattern (tương tự MySQL TypeScript)

### 🔑 Điểm Nổi Bật

#### 1. **Mongoose ODM**

**a) Schema Definition với Validation:**
```typescript
const userSchema = new Schema<IUser>({
  email: {
    type: String,
    required: [true, 'Email là bắt buộc'],
    unique: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email không hợp lệ'],
    index: true
  },
  username: {
    type: String,
    required: true,
    minlength: [3, 'Username phải có ít nhất 3 ký tự'],
    maxlength: [30, 'Username không được vượt quá 30 ký tự']
  }
});
```

**b) Indexes:**
```typescript
// Single field index
userSchema.index({ email: 1 });

// Compound index
userSchema.index({ email: 1, isActive: 1 });

// Text index (full-text search)
userSchema.index({ firstName: 'text', lastName: 'text' });
```

**c) Virtuals:**
```typescript
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});
```

**d) Instance Methods:**
```typescript
userSchema.methods.getPublicProfile = function() {
  return {
    _id: this._id,
    email: this.email,
    username: this.username,
    // ... exclude password
  };
};
```

**e) Static Methods:**
```typescript
userSchema.statics.findByEmail = function(email: string) {
  return this.findOne({ email: email.toLowerCase() });
};
```

**f) Hooks (Middleware):**
```typescript
// Pre-save hook
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  // Hash password here
  next();
});

// Post-save hook
userSchema.post('save', function(doc, next) {
  console.log(`User ${doc.username} đã được lưu`);
  next();
});
```

#### 2. **MongoDB Aggregation Pipeline**

Dự án này có **AggregationService** với nhiều ví dụ từ cơ bản đến nâng cao:

**a) Basic Aggregation:**
```typescript
Post.aggregate([
  { $match: { isPublished: true } },
  { $group: { _id: '$author', count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])
```

**b) Lookup (JOIN):**
```typescript
Post.aggregate([
  { $match: { isPublished: true } },
  {
    $lookup: {
      from: 'users',
      localField: 'author',
      foreignField: '_id',
      as: 'authorDetails'
    }
  },
  { $unwind: '$authorDetails' }
])
```

**c) Facet (Multiple Pipelines):**
```typescript
Post.aggregate([
  {
    $facet: {
      tagsStats: [/* pipeline 1 */],
      monthlyStats: [/* pipeline 2 */],
      topAuthors: [/* pipeline 3 */]
    }
  }
])
```

**d) Conditional Logic:**
```typescript
{
  $addFields: {
    popularityCategory: {
      $cond: {
        if: { $gte: ['$popularityScore', 1000] },
        then: 'Very Popular',
        else: { /* nested conditions */ }
      }
    }
  }
}
```

#### 3. **MongoDB Transactions**

**TransactionService** minh họa cách sử dụng transactions:

```typescript
const session = await mongoose.startSession();
session.startTransaction();

try {
  const user = new User(userData);
  await user.save({ session });
  
  const post = new Post({ ...postData, author: user._id });
  await post.save({ session });
  
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
} finally {
  session.endSession();
}
```

**Lưu ý**: MongoDB transactions yêu cầu **Replica Set** hoặc **Sharded Cluster**.

#### 4. **Singleton Pattern cho Database Connection**

```typescript
class Database {
  private static instance: Database;
  
  static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }
}
```

#### 5. **Connection Pooling**

```typescript
await mongoose.connect(uri, {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  retryWrites: true
});
```

### 📚 Concepts Được Học

✅ **Mongoose ODM** - Object Document Mapper cho MongoDB  
✅ **Schema Validation** - Validate data trước khi lưu  
✅ **Virtuals** - Computed fields  
✅ **Hooks** - Pre/post save/remove middleware  
✅ **Indexes** - Single, compound, text indexes  
✅ **Aggregation Pipeline** - Complex data processing  
✅ **Lookup** - Join collections  
✅ **Facet** - Multiple pipelines  
✅ **Transactions** - ACID operations  
✅ **Connection Pooling** - Quản lý connections  
✅ **Singleton Pattern** - Database instance management  

---

## ⚖️ So Sánh và Đánh Giá

### 📊 Bảng So Sánh

| Tiêu Chí | MySQL + Go | MySQL + TypeScript | MongoDB + TypeScript |
|----------|------------|-------------------|---------------------|
| **Database Type** | Relational (SQL) | Relational (SQL) | Document (NoSQL) |
| **Language** | Go | TypeScript | TypeScript |
| **ORM/ODM** | GORM | Prisma | Mongoose |
| **Type Safety** | Go types | TypeScript + Prisma | TypeScript + Mongoose |
| **Schema** | Go structs + tags | Prisma schema | Mongoose schemas |
| **Migrations** | Auto-migrate | Prisma migrations | Manual/scripts |
| **Relationships** | Foreign keys | Foreign keys | References |
| **Queries** | GORM + Raw SQL | Prisma + Raw SQL | Mongoose + Aggregation |
| **Transactions** | ✅ Native | ✅ Native | ✅ (Replica Set) |
| **Architecture** | Clean Architecture | MVC | MVC |
| **Learning Curve** | Medium | Easy | Medium |

### 🎯 Khi Nào Dùng Gì?

#### **MySQL + Go (GORM)**
✅ Khi cần **performance cao**  
✅ Khi team quen với **Go**  
✅ Khi cần **strong typing** và **compile-time safety**  
✅ Khi cần **clean architecture** rõ ràng  
✅ Khi làm việc với **microservices**  

#### **MySQL + TypeScript (Prisma)**
✅ Khi team quen với **TypeScript/JavaScript**  
✅ Khi cần **developer experience tốt** (Prisma Studio)  
✅ Khi cần **type safety** mạnh mẽ  
✅ Khi cần **migration system** tốt  
✅ Khi làm **full-stack** với TypeScript  

#### **MongoDB + TypeScript (Mongoose)**
✅ Khi cần **flexible schema**  
✅ Khi dữ liệu có cấu trúc **nested/hierarchical**  
✅ Khi cần **horizontal scaling**  
✅ Khi làm việc với **unstructured data**  
✅ Khi cần **aggregation pipelines** mạnh mẽ  

---

## 🏆 Best Practices Được Áp Dụng

### 1. **Separation of Concerns**
- ✅ Tách biệt rõ ràng các layers (Handler → Usecase → Repository)
- ✅ Business logic không phụ thuộc vào HTTP/database

### 2. **Dependency Injection**
- ✅ Inject dependencies qua constructors
- ✅ Dễ dàng test và mock

### 3. **Error Handling**
- ✅ Centralized error handling
- ✅ Consistent error responses
- ✅ Proper HTTP status codes

### 4. **Database Optimization**
- ✅ **Indexes** cho các queries phổ biến
- ✅ **Connection pooling** để tối ưu performance
- ✅ **Avoid N+1** problem (Preload, Include, Populate)

### 5. **Type Safety**
- ✅ TypeScript types cho tất cả data structures
- ✅ Prisma/Mongoose schemas cho validation

### 6. **Configuration Management**
- ✅ Environment variables
- ✅ Config files tách biệt
- ✅ Validation cho config

### 7. **Logging**
- ✅ Structured logging
- ✅ Log levels (info, error, warn)
- ✅ Request logging

### 8. **Graceful Shutdown**
- ✅ Handle SIGTERM/SIGINT
- ✅ Close database connections
- ✅ Timeout cho shutdown

### 9. **Code Organization**
- ✅ Clear folder structure
- ✅ Consistent naming conventions
- ✅ Comments và documentation

### 10. **Testing**
- ✅ Test files cho repositories/services
- ✅ Unit tests và integration tests

---

## 📖 Điểm Học Tập Quan Trọng

### 🎓 SQL vs NoSQL

#### **SQL (MySQL)**
- **Structured data** với fixed schema
- **ACID transactions** đảm bảo data integrity
- **JOINs** để query data từ nhiều tables
- **Normalization** để tránh data duplication
- **Vertical scaling** (tăng server resources)

#### **NoSQL (MongoDB)**
- **Flexible schema** - dữ liệu có thể thay đổi structure
- **Document-based** - lưu data dạng JSON-like documents
- **Horizontal scaling** - dễ dàng scale out
- **Aggregation pipelines** cho complex queries
- **Embedded documents** - lưu related data trong cùng document

### 🎓 ORM vs ODM

#### **ORM (Object-Relational Mapping)**
- **GORM, Prisma** - map objects sang relational tables
- **SQL queries** được generate tự động
- **Relationships** qua foreign keys
- **Migrations** để quản lý schema changes

#### **ODM (Object-Document Mapping)**
- **Mongoose** - map objects sang MongoDB documents
- **NoSQL queries** với MongoDB query language
- **References** hoặc **embedded documents**
- **Schema validation** ở application level

### 🎓 Architecture Patterns

#### **Clean Architecture (Go project)**
```
Handler → Usecase → Repository → Database
```
- **Dependency Inversion**: Domain layer không phụ thuộc vào infrastructure
- **Testability**: Dễ dàng mock dependencies
- **Flexibility**: Có thể thay đổi database/HTTP framework

#### **MVC Pattern (TypeScript projects)**
```
Routes → Controllers → Services → Database
```
- **Separation**: Tách biệt routing, business logic, data access
- **Simplicity**: Dễ hiểu và maintain
- **Standard**: Pattern phổ biến trong web development

### 🎓 Database Concepts

#### **Indexes**
- **Single field index**: Tăng tốc queries trên một field
- **Compound index**: Tối ưu queries với nhiều fields
- **Text index**: Full-text search
- **Unique index**: Đảm bảo giá trị duy nhất

#### **Relationships**
- **One-to-Many**: User → Posts (SQL: foreign key, NoSQL: reference/embed)
- **Many-to-Many**: Posts ↔ Tags (SQL: junction table, NoSQL: arrays)
- **One-to-One**: User → Profile (SQL: foreign key, NoSQL: embed)

#### **Transactions**
- **ACID properties**: Atomicity, Consistency, Isolation, Durability
- **Use cases**: Transfer money, create order with items
- **MongoDB**: Cần Replica Set để support transactions

#### **Connection Pooling**
- **Purpose**: Reuse connections thay vì tạo mới mỗi request
- **Benefits**: Giảm overhead, tăng performance
- **Configuration**: Max connections, idle timeout

### 🎓 Query Optimization

#### **Avoid N+1 Problem**
```typescript
// ❌ BAD: N+1 queries
users.forEach(user => {
  const posts = await getPostsByUser(user.id); // N queries
});

// ✅ GOOD: Single query với JOIN
const users = await getUsersWithPosts(); // 1 query
```

#### **Use Indexes**
- Index các fields thường dùng trong WHERE, ORDER BY
- Compound indexes cho queries với nhiều conditions

#### **Pagination**
- Luôn paginate khi query large datasets
- Use `LIMIT` và `OFFSET` (SQL) hoặc `limit` và `skip` (MongoDB)

---

## 🎯 Kết Luận

Ba dự án này cung cấp một **nền tảng vững chắc** để học về:

1. ✅ **SQL databases** (MySQL) với Go và TypeScript
2. ✅ **NoSQL databases** (MongoDB) với TypeScript
3. ✅ **ORM/ODM patterns** và best practices
4. ✅ **Architecture patterns** (Clean Architecture, MVC)
5. ✅ **Database optimization** (indexes, connection pooling)
6. ✅ **Advanced queries** (aggregations, transactions)

Mỗi dự án có **điểm mạnh riêng** và phù hợp với các use cases khác nhau. Việc hiểu sâu cả ba sẽ giúp bạn:
- Chọn đúng công nghệ cho từng project
- Hiểu trade-offs giữa các approaches
- Apply best practices vào thực tế

---

*Tài liệu này được tạo để hỗ trợ việc học tập và hiểu sâu về database integration patterns.*

