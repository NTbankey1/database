# 12. Best Practices - MongoDB

## 1. Schema Design

### ✅ DO: Embed Small, Frequently Accessed Data

```typescript
// ✅ Good: Embed address
{
  email: "user@example.com",
  address: {
    street: "123 Main St",
    city: "New York"
  }
}
```

### ✅ DO: Reference Large or Frequently Changed Data

```typescript
// ✅ Good: Reference posts
{
  _id: ObjectId("user123"),
  email: "user@example.com"
  // Don't embed all posts here
}
```

## 2. Index Best Practices

### ✅ DO: Create Indexes for Frequently Queried Fields

```typescript
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
```

### ✅ DO: Use Compound Indexes for Multi-field Queries

```typescript
userSchema.index({ email: 1, isActive: 1 });
```

## 3. Query Optimization

### ✅ DO: Use Projection to Limit Fields

```typescript
const users = await User.find().select('email username');
```

### ✅ DO: Use Lean Queries for Read-only Operations

```typescript
const users = await User.find().lean();
```

## 4. Aggregation Best Practices

### ✅ DO: Use $match Early in Pipeline

```typescript
// ✅ Good: Filter early
Post.aggregate([
  { $match: { published: true } }, // Filter first
  { $group: { _id: '$author', count: { $sum: 1 } } }
]);
```

---

**Previous:** [03. Concepts](03-concepts.md)
