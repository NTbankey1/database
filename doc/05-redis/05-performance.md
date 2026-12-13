# 05. Performance - Redis Project

## 📋 Overview

Performance optimization cho Redis.

## ⚡ Optimization Strategies

### 1. Connection Pooling

```typescript
const redis = new Redis({
    host: 'localhost',
    port: 6379,
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
});
```

### 2. Pipeline Operations

```typescript
const pipeline = redis.pipeline();
pipeline.set('key1', 'value1');
pipeline.set('key2', 'value2');
await pipeline.exec();
```

### 3. Memory Optimization

- Use appropriate data structures
- Set TTL cho cached data
- Monitor memory usage

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Redis concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










