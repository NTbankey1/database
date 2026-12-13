# 11. Real-World Scenarios - MongoDB Project

## 📋 Overview

Real-world scenarios với MongoDB.

## 📝 Content Management Use Case

### Requirements

- Flexible schema cho content
- Nested comments
- Tags và categories

### Schema Design

```typescript
const postSchema = new Schema({
    title: String,
    content: String,
    tags: [String],
    comments: [{
        content: String,
        author: { type: Schema.Types.ObjectId, ref: 'User' },
        replies: [{
            content: String,
            author: { type: Schema.Types.ObjectId, ref: 'User' }
        }]
    }]
});
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










