# 10. Advanced Topics - MySQL TypeScript Project

## 📋 Overview

Advanced topics trong MySQL TypeScript project với Prisma.

## 🔧 Advanced Prisma Features

### Raw Queries

```typescript
const users = await prisma.$queryRaw<User[]>`
    SELECT * FROM users WHERE email = ${email}
`;
```

### Transactions

```typescript
await prisma.$transaction([
    prisma.user.create({ data: userData }),
    prisma.post.create({ data: postData }),
]);
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [12. Best Practices](12-best-practices.md) - Best practices










