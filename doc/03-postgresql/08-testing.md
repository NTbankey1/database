# 08. Testing - PostgreSQL Project

## 📋 Overview

Testing strategies cho PostgreSQL project.

## 🧪 Test Setup

### Test Database

```typescript
// Use test database
const testDbUrl = process.env.TEST_DATABASE_URL;
const prisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });
```

## 🔗 Related Documents

- [04. Code Walkthrough](04-code-walkthrough.md) - Code structure
- [12. Best Practices](12-best-practices.md) - Best practices










