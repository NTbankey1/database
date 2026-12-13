# 07. Security - Redis Project

## 📋 Overview

Security best practices cho Redis.

## 🔒 Security Features

### 1. Authentication

```typescript
const redis = new Redis({
    password: process.env.REDIS_PASSWORD,
});
```

### 2. ACL (Access Control Lists)

Redis 6+ supports ACL for fine-grained access control.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices










