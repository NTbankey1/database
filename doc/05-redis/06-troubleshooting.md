# 06. Troubleshooting - Redis Project

## 📋 Overview

Troubleshooting guide cho Redis project.

## 🔍 Common Issues

### 1. Connection Errors

**Solution**: Check Redis server status

```bash
redis-cli ping
```

### 2. Memory Issues

**Solution**: Monitor memory usage

```bash
redis-cli INFO memory
```

### 3. Key Expiration

**Solution**: Check TTL

```typescript
const ttl = await redis.ttl(key);
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










