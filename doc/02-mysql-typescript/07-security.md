# 07. Security - MySQL TypeScript Project

## 📋 Overview

Security best practices cho MySQL TypeScript project.

## 🔒 Security Best Practices

### 1. SQL Injection Prevention

Prisma tự động sử dụng parameterized queries:

```typescript
// ✅ SAFE
await prisma.user.findUnique({
    where: { email: userInput }
});
```

### 2. Input Validation

```typescript
// Handler validation
if (!email || !username) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
}

// Service validation
if (!isValidEmail(email)) {
    throw new Error('Invalid email format');
}
```

### 3. Password Hashing

```typescript
import bcrypt from 'bcrypt';

const hashedPassword = await bcrypt.hash(password, 10);
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices










