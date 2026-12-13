# 05. Performance - MySQL TypeScript Project

## 📋 Overview

Tài liệu này phân tích performance của MySQL TypeScript project với Prisma.

## ⚡ Query Optimization

### 1. Use Include Instead of Separate Queries

**❌ Bad** (N+1 queries):
```typescript
const users = await prisma.user.findMany();
for (const user of users) {
    const posts = await prisma.post.findMany({ where: { authorId: user.id } });
}
```

**✅ Good** (Single query):
```typescript
const users = await prisma.user.findMany({
    include: { posts: true }
});
```

### 2. Select Specific Fields

```typescript
const users = await prisma.user.findMany({
    select: {
        id: true,
        email: true,
        username: true,
        // Exclude password
    }
});
```

### 3. Use Indexes

Prisma schema với indexes:
```prisma
model User {
  email String @unique @db.VarChar(255)
  @@index([email], name: "idx_user_email")
}
```

## 🔗 Related Documents

- [02. Dataflow](02-dataflow.md) - Data flow
- [03. Concepts](03-concepts.md) - Concepts










