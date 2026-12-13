# 06. Troubleshooting - MongoDB Project

## 📋 Overview

Troubleshooting guide cho MongoDB project.

## 🔍 Common Issues

### 1. Duplicate Key Error (E11000)

```typescript
try {
    await User.create(userData);
} catch (error: any) {
    if (error.code === 11000) {
        throw new Error('Email đã tồn tại');
    }
    throw error;
}
```

### 2. Cast Error

```typescript
import { Types } from 'mongoose';

if (!Types.ObjectId.isValid(id)) {
    throw new Error('ID không hợp lệ');
}
```

### 3. Transaction Not Supported

MongoDB transactions require Replica Set:

```bash
mongod --replSet rs0
mongosh
rs.initiate()
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










