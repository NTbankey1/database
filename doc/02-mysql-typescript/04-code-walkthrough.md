# 04. Code Walkthrough - MySQL TypeScript Project

## 📋 Overview

Tài liệu này phân tích chi tiết từng file code quan trọng trong MySQL TypeScript project.

## 📁 File-by-File Analysis

### 1. database.ts - Prisma Client Singleton

**Location**: `src/config/database.ts`

**Purpose**: Manage Prisma Client instance với singleton pattern

```typescript
import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

declare global {
    var __prisma: PrismaClient | undefined;
}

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

**Key Points**:
- Singleton pattern để tránh multiple instances
- Development: reuse instance với global
- Production: create new instance
- Logging configured based on environment

### 2. userService.ts - Business Logic

**Location**: `src/services/userService.ts`

**Purpose**: Implement business logic cho users

```typescript
export class UserService {
    async createUser(data: CreateUserData): Promise<User> {
        // Check uniqueness
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: data.email },
                    { username: data.username },
                ],
            },
        });

        if (existingUser) {
            throw new Error('Email already exists');
        }

        return prisma.user.create({ data });
    }
}
```

**Design Decisions**:
- Business validation trong service layer
- Type-safe với Prisma types
- Clear error messages

### 3. userController.ts - HTTP Handlers

**Location**: `src/controllers/userController.ts`

**Purpose**: Handle HTTP requests và responses

```typescript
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

**Design Decisions**:
- Extract data từ request
- Call service layer
- Format JSON response
- Handle errors appropriately

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [02. Dataflow](02-dataflow.md) - Data flow
- [03. Concepts](03-concepts.md) - Concepts










