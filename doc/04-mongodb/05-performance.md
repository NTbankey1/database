# 05. Performance - MongoDB Project

## 📋 Overview

Performance optimization cho MongoDB.

## ⚡ Optimization Strategies

### 1. Indexes

```typescript
// Single field index
userSchema.index({ email: 1 });

// Compound index
userSchema.index({ email: 1, isActive: 1 });

// Text index
userSchema.index({ firstName: 'text', lastName: 'text' });
```

### 2. Projection

```typescript
// Only select needed fields
const users = await User.find().select('username email');
```

### 3. Lean Queries

```typescript
// Faster: returns plain objects
const users = await User.find().lean();
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - MongoDB concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










