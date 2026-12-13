# 11. Real-World Scenarios - Redis Project

## 📋 Overview

Real-world scenarios với Redis.

## 🎯 Session Store Use Case

### Requirements

- Store user sessions
- TTL-based expiration
- Fast access

### Implementation

```typescript
async setSession(sessionId: string, userId: string, ttl: number = 3600) {
    await cacheService.setJSON(`session:${sessionId}`, { userId }, ttl);
}

async getSession(sessionId: string) {
    return await cacheService.getJSON(`session:${sessionId}`);
}
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










