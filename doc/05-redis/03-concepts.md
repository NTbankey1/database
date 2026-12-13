# 03. Concepts - Redis

## 1. Caching Strategies

### Cache-Aside (Lazy Loading)

```typescript
async function getUser(id: string) {
  // 1. Check cache
  let user = await redis.get(`user:${id}`);
  if (user) return JSON.parse(user);
  
  // 2. Cache miss - query database
  user = await db.user.findUnique({ where: { id } });
  
  // 3. Store in cache
  await redis.setex(`user:${id}`, 3600, JSON.stringify(user));
  return user;
}
```

### Write-Through

```typescript
async function updateUser(id: string, data: UserData) {
  // 1. Update database
  const user = await db.user.update({ where: { id }, data });
  
  // 2. Update cache
  await redis.setex(`user:${id}`, 3600, JSON.stringify(user));
  return user;
}
```

## 2. Data Structures

### Strings

```typescript
await redis.set('key', 'value');
await redis.setex('key', 60, 'value'); // With TTL
const value = await redis.get('key');
```

### Hashes

```typescript
await redis.hset('user:1', 'email', 'user@example.com');
await redis.hset('user:1', 'username', 'testuser');
const email = await redis.hget('user:1', 'email');
const user = await redis.hgetall('user:1');
```

### Sorted Sets (Leaderboards)

```typescript
await redis.zadd('leaderboard', 100, 'user1');
await redis.zadd('leaderboard', 200, 'user2');
const topUsers = await redis.zrevrange('leaderboard', 0, 9);
```

## 3. Pub/Sub

```typescript
// Publisher
await redis.publish('notifications', JSON.stringify({ message: 'Hello' }));

// Subscriber
redis.subscribe('notifications', (message) => {
  console.log('Received:', message);
});
```

---

**Next:** [12. Best Practices](12-best-practices.md)
