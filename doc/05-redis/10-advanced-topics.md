# 10. Advanced Topics - Redis Project

## 📋 Overview

Advanced Redis features.

## 🔧 Advanced Features

### 1. Pub/Sub

```typescript
// Publisher
await redis.publish('channel', 'message');

// Subscriber
redis.subscribe('channel');
redis.on('message', (channel, message) => {
    console.log(message);
});
```

### 2. Lua Scripting

```typescript
const script = `
    return redis.call('get', KEYS[1])
`;
const result = await redis.eval(script, 1, 'key');
```

### 3. Streams

Redis Streams cho event sourcing và messaging.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










