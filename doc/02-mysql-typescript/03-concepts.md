# 03. Concepts - MySQL TypeScript Project

## 📋 Overview

Tài liệu này giải thích các concepts quan trọng trong MySQL TypeScript project.

## 🔑 Key Concepts

### 1. Prisma ORM

Prisma là một modern ORM với type safety và excellent developer experience.

**Features**:
- Type-safe database access
- Auto-generated TypeScript types
- Migration system
- Prisma Studio GUI

### 2. Type Safety

Prisma generates TypeScript types từ schema:

```typescript
// Types are automatically generated
import { User, Post } from '@prisma/client';

const user: User = await prisma.user.findUnique({
    where: { id: 1 }
});
```

### 3. Migrations

Prisma Migrate manages database schema changes:

```bash
# Create migration
npx prisma migrate dev --name add_user_table

# Apply migrations
npx prisma migrate deploy
```

### 4. Service Layer Pattern

Business logic được tách riêng trong Service layer:

```typescript
export class UserService {
    async createUser(data: CreateUserData): Promise<User> {
        // Business logic here
    }
}
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [02. Dataflow](02-dataflow.md) - Data flow










