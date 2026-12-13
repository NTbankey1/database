# 10. Advanced Topics - MongoDB Project

## 📋 Overview

Advanced MongoDB features.

## 🔧 Advanced Features

### 1. Aggregation Pipelines

```typescript
const result = await Post.aggregate([
    { $match: { published: true } },
    { $group: { _id: '$author', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
]);
```

### 2. Change Streams

```typescript
const changeStream = Post.watch();
changeStream.on('change', (change) => {
    console.log('Change:', change);
});
```

### 3. Sharding

MongoDB sharding cho horizontal scaling.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










