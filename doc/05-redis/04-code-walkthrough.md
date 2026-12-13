# 04. Code Walkthrough - Redis Project

## 📋 Overview

Phân tích code của Redis project với TypeScript.

## 📁 Key Files

### cacheService.ts

```typescript
export class CacheService {
    // SET với TTL
    async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
        if (ttlSeconds) {
            await redis.setex(key, ttlSeconds, value);
        } else {
            await redis.set(key, value);
        }
    }
    
    // GET
    async get(key: string): Promise<string | null> {
        return await redis.get(key);
    }
    
    // JSON operations
    async setJSON<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
        const jsonString = JSON.stringify(value);
        await this.set(key, jsonString, ttlSeconds);
    }
}
```

**Redis Features**:
- String operations
- TTL management
- JSON serialization
- Hash operations

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - Redis concepts










