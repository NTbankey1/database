# 08. Testing - MongoDB Project

## 📋 Overview

Testing strategies cho MongoDB project.

## 🧪 Test Setup

### MongoDB Memory Server

```typescript
import { MongoMemoryServer } from 'mongodb-memory-server';

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
});
```

## 🔗 Related Documents

- [04. Code Walkthrough](04-code-walkthrough.md) - Code structure
- [12. Best Practices](12-best-practices.md) - Best practices










