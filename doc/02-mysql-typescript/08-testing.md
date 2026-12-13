# 08. Testing - MySQL TypeScript Project

## 📋 Overview

Testing strategies cho MySQL TypeScript project.

## 🧪 Unit Testing

### Mock Prisma Client

```typescript
import { PrismaClient } from '@prisma/client';

const mockPrisma = {
    user: {
        create: jest.fn(),
        findUnique: jest.fn(),
    }
} as unknown as PrismaClient;

const userService = new UserService(mockPrisma);
```

## 🔗 Related Documents

- [04. Code Walkthrough](04-code-walkthrough.md) - Code structure
- [12. Best Practices](12-best-practices.md) - Best practices










