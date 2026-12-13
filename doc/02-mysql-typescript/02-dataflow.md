# 02. Dataflow - MySQL TypeScript Project

## 📋 Overview

Tài liệu này mô tả chi tiết luồng dữ liệu trong MySQL TypeScript project, từ HTTP request đến database và ngược lại.

## 🔄 Request Flow

### Complete Request Flow

```mermaid
sequenceDiagram
    participant Client
    participant Express
    participant Routes
    participant Controller
    participant Service
    participant Prisma
    participant MySQL
    
    Client->>Express: HTTP POST /api/users
    Express->>Routes: Route matching
    Routes->>Controller: createUser(req, res)
    Controller->>Controller: Extract req.body
    Controller->>Service: createUser(data)
    Service->>Service: Validate business rules
    Service->>Prisma: prisma.user.create({data})
    Prisma->>MySQL: INSERT INTO users ...
    MySQL-->>Prisma: Success/Error
    Prisma-->>Service: User object
    Service-->>Controller: User
    Controller->>Controller: Format JSON response
    Controller-->>Express: res.json({data: user})
    Express-->>Client: HTTP 201 Created
```

## 📤 Response Flow

### Response Transformation

1. **MySQL Result** → Prisma maps to TypeScript types
2. **TypeScript Object** → Service returns typed object
3. **Service Result** → Controller formats JSON
4. **JSON Response** → Express sends HTTP response

## ❌ Error Flow

### Error Propagation

```mermaid
sequenceDiagram
    participant MySQL
    participant Prisma
    participant Service
    participant Controller
    participant Client
    
    MySQL-->>Prisma: Error: Duplicate entry
    Prisma-->>Service: PrismaClientKnownRequestError
    Service->>Service: Transform error
    Service-->>Controller: Error("email already exists")
    Controller->>Controller: Format error response
    Controller-->>Client: HTTP 400 Bad Request
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Kiến trúc tổng quan
- [03. Concepts](03-concepts.md) - Concepts chi tiết










