# 12. Best Practices - Redis

## 1. Caching Best Practices

### ✅ DO: Set Appropriate TTL

```typescript
// ✅ Good: Set TTL based on data volatility
await redis.setex('user:1', 3600, userData); // 1 hour for user data
await redis.setex('posts:list', 300, postsData); // 5 minutes for list
```

### ✅ DO: Use Namespace Keys

```typescript
// ✅ Good: Namespace keys
await redis.set('user:1', userData);
await redis.set('post:1', postData);
```

## 2. Memory Management

### ✅ DO: Monitor Memory Usage

```bash
redis-cli INFO memory
```

### ✅ DO: Use Eviction Policies

```conf
maxmemory 256mb
maxmemory-policy allkeys-lru
```

## 3. Performance

### ✅ DO: Use Pipeline for Multiple Operations

```typescript
const pipeline = redis.pipeline();
pipeline.set('key1', 'value1');
pipeline.set('key2', 'value2');
await pipeline.exec();
```

---

**Previous:** [03. Concepts](03-concepts.md)
