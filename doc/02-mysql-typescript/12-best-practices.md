# 12. Best Practices - MySQL TypeScript Project

## 📋 Overview

Best practices cho MySQL TypeScript project với Prisma.

## 🏗️ Architecture Best Practices

### 1. Service Layer Pattern

- Business logic trong services
- Controllers chỉ handle HTTP
- Services reusable

### 2. Type Safety

- Use Prisma generated types
- Define interfaces cho DTOs
- Avoid `any` types

### 3. Error Handling

```typescript
try {
    const user = await userService.createUser(data);
    res.status(201).json({ data: user });
} catch (error: any) {
    res.status(400).json({ error: error.message });
}
```

## 🚀 Performance Best Practices

### 1. Use Include

```typescript
// ✅ Good
const user = await prisma.user.findUnique({
    where: { id: 1 },
    include: { posts: true }
});
```

### 2. Select Specific Fields

```typescript
const users = await prisma.user.findMany({
    select: { id: true, email: true }
});
```

### 3. Pagination

```typescript
const users = await prisma.user.findMany({
    skip: (page - 1) * limit,
    take: limit
});
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [05. Performance](05-performance.md) - Performance optimization

## 📚 References

- [Prisma Best Practices](https://www.prisma.io/docs/guides/performance-and-optimization)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
