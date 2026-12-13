# 01. Architecture - MySQL TypeScript Project

## 📋 Overview

Tài liệu này phân tích chi tiết kiến trúc của MySQL TypeScript project, sử dụng **MVC Pattern** với Prisma ORM và Express.js.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Hiểu rõ MVC Pattern và các layers
- ✅ Nắm được Prisma Client lifecycle
- ✅ Hiểu cách Prisma tích hợp vào MVC
- ✅ Biết cách tổ chức project structure
- ✅ Hiểu TypeScript type safety với Prisma

## 📚 Prerequisites

- Kiến thức cơ bản về TypeScript
- Hiểu về REST API
- Kiến thức về Prisma ORM
- Hiểu về Express.js

## 🏗️ MVC Architecture Overview

### What is MVC Pattern?

MVC (Model-View-Controller) là một architectural pattern tách biệt application thành 3 components:

- **Model**: Data và business logic
- **View**: Presentation layer (trong API, đây là JSON responses)
- **Controller**: Handles user input và coordinates Model và View

### MVC in API Context

Trong API context, MVC được adapt như sau:

- **Model**: Prisma models và database schema
- **View**: JSON responses (không có HTML views)
- **Controller**: HTTP request handlers

## 📐 Architecture Layers

### Layer Diagram

```mermaid
graph TB
    subgraph "External Layer"
        HTTP[HTTP Request/Response]
        DB[(MySQL Database)]
    end
    
    subgraph "Routes Layer"
        Routes[Express Routes<br/>- Route definitions<br/>- Middleware]
    end
    
    subgraph "Controller Layer"
        Controller[Controllers<br/>- Request handling<br/>- Response formatting]
    end
    
    subgraph "Service Layer"
        Service[Services<br/>- Business logic<br/>- Validation]
    end
    
    subgraph "Prisma Layer"
        Prisma[Prisma Client<br/>- Type-safe queries<br/>- Database access]
    end
    
    HTTP --> Routes
    Routes --> Controller
    Controller --> Service
    Service --> Prisma
    Prisma --> DB
    
    style Controller fill:#e1f5ff
    style Service fill:#fff4e1
    style Prisma fill:#e8f5e9
```

### Layer Responsibilities

#### 1. Routes Layer

**Location**: `src/routes/`

**Responsibilities**:
- Define API endpoints
- Apply middleware
- Route requests to controllers

**Example**:
```typescript
// routes/userRoutes.ts
import { Router } from 'express';
import { userController } from '../controllers/userController';

const router = Router();

router.post('/users', userController.createUser.bind(userController));
router.get('/users', userController.getAllUsers.bind(userController));
router.get('/users/:id', userController.getUserById.bind(userController));

export default router;
```

#### 2. Controller Layer

**Location**: `src/controllers/`

**Responsibilities**:
- Handle HTTP requests và responses
- Extract data từ requests
- Call services
- Format responses
- Handle HTTP errors

**Example**:
```typescript
// controllers/userController.ts
export class UserController {
    async createUser(req: Request, res: Response): Promise<void> {
        try {
            const user = await userService.createUser(req.body);
            res.status(201).json({ data: user });
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }
}
```

#### 3. Service Layer

**Location**: `src/services/`

**Responsibilities**:
- Business logic
- Data validation
- Orchestrate Prisma calls
- Error handling

**Example**:
```typescript
// services/userService.ts
export class UserService {
    async createUser(data: CreateUserData): Promise<User> {
        // Business validation
        const existingUser = await prisma.user.findFirst({
            where: { email: data.email }
        });
        
        if (existingUser) {
            throw new Error('Email already exists');
        }
        
        // Create user
        return await prisma.user.create({ data });
    }
}
```

#### 4. Prisma Layer

**Location**: `prisma/schema.prisma` và `src/config/database.ts`

**Responsibilities**:
- Define database schema
- Generate TypeScript types
- Execute type-safe queries
- Manage database connections

**Example**:
```typescript
// config/database.ts
import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

if (process.env.NODE_ENV === 'production') {
    prisma = new PrismaClient({
        log: ['error', 'warn'],
    });
} else {
    if (!global.__prisma) {
        global.__prisma = new PrismaClient({
            log: ['query', 'error', 'warn'],
        });
    }
    prisma = global.__prisma;
}

export default prisma;
```

## 🔄 Prisma Client Lifecycle

### Singleton Pattern

Prisma Client được implement như singleton để tránh tạo quá nhiều connections:

```typescript
// config/database.ts
declare global {
    var __prisma: PrismaClient | undefined;
}

if (process.env.NODE_ENV === 'production') {
    prisma = new PrismaClient();
} else {
    if (!global.__prisma) {
        global.__prisma = new PrismaClient();
    }
    prisma = global.__prisma;
}
```

**Why Singleton?**:
- Prevents connection pool exhaustion
- Reuses connection pool
- Better performance
- Important trong development với hot-reload

### Connection Pooling

Prisma tự động manage connection pool:

```typescript
// Prisma Client configuration
const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL,
        },
    },
});
```

**Connection Pool Settings** (in DATABASE_URL):
```
DATABASE_URL="mysql://user:password@localhost:3306/dbname?connection_limit=10&pool_timeout=20"
```

## 📁 Project Structure

### Directory Tree

```
mysql-typescript/
├── src/
│   ├── config/
│   │   ├── database.ts          # Prisma Client instance
│   │   └── env.ts                # Environment config
│   ├── controllers/
│   │   ├── userController.ts     # User HTTP handlers
│   │   └── postController.ts     # Post HTTP handlers
│   ├── services/
│   │   ├── userService.ts        # User business logic
│   │   └── postService.ts        # Post business logic
│   ├── routes/
│   │   ├── userRoutes.ts         # User routes
│   │   └── postRoutes.ts         # Post routes
│   ├── utils/
│   │   └── errorHandler.ts       # Error handling middleware
│   └── index.ts                  # Application entry point
├── prisma/
│   ├── schema.prisma             # Database schema
│   ├── seed.ts                   # Seed data
│   └── migrations/               # Migration files
├── package.json
└── tsconfig.json
```

## 🎨 Design Patterns

### 1. MVC Pattern

**Separation of Concerns**:
- Routes: Routing logic
- Controllers: HTTP handling
- Services: Business logic
- Prisma: Data access

### 2. Service Layer Pattern

**Purpose**: Separate business logic from HTTP concerns

**Benefits**:
- Reusable business logic
- Easy to test
- Can be used by different interfaces (HTTP, CLI, etc.)

### 3. Singleton Pattern (Prisma Client)

**Purpose**: Single Prisma Client instance

**Benefits**:
- Prevents connection pool exhaustion
- Better performance
- Consistent connection management

## 🔌 Prisma Integration

### Schema Definition

```prisma
// prisma/schema.prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique @db.VarChar(255)
  username  String   @unique @db.VarChar(100)
  firstName String   @db.VarChar(100)
  lastName  String   @db.VarChar(100)
  password  String   @db.VarChar(255)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  posts Post[]
  
  @@index([email], name: "idx_user_email")
  @@map("users")
}
```

### Type Generation

Prisma tự động generate TypeScript types:

```typescript
import { User, Post } from '@prisma/client';

// User type is automatically generated from schema
const user: User = {
    id: 1,
    email: 'user@example.com',
    // ... other fields
};
```

### Query API

```typescript
// Type-safe queries
const user = await prisma.user.findUnique({
    where: { id: 1 },
    include: { posts: true }
});

// TypeScript knows the return type
// user.posts is typed as Post[]
```

## 📊 Architecture Benefits

### 1. Type Safety

Prisma generates TypeScript types từ schema, đảm bảo type safety:

```typescript
// Compile-time type checking
const user = await prisma.user.findUnique({
    where: { id: 1 }
});
// TypeScript knows user is User | null
```

### 2. Developer Experience

- Prisma Studio: GUI để view/edit data
- Auto-completion trong IDE
- Type-safe queries

### 3. Maintainability

- Clear separation of concerns
- Easy to understand structure
- Easy to modify

### 4. Testability

Services có thể test độc lập:

```typescript
// Mock Prisma Client
const mockPrisma = {
    user: {
        create: jest.fn(),
        findUnique: jest.fn(),
    }
};

const userService = new UserService(mockPrisma);
```

## 🔍 Key Takeaways

1. **MVC Pattern** tách biệt routing, business logic, và data access
2. **Service Layer** chứa business logic, tách biệt khỏi HTTP
3. **Prisma Client** singleton pattern để manage connections
4. **Type Safety** với Prisma generated types
5. **Clear Structure** dễ maintain và test

## 🔗 Related Documents

- [02. Dataflow](02-dataflow.md) - Luồng dữ liệu chi tiết
- [03. Concepts](03-concepts.md) - Concepts chi tiết
- [04. Code Walkthrough](04-code-walkthrough.md) - Phân tích code
- [12. Best Practices](12-best-practices.md) - Best practices

## 📚 References

- [Prisma Documentation](https://www.prisma.io/docs)
- [Express.js Documentation](https://expressjs.com/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)










