# 03. Concepts - MongoDB

## 1. Document Model

MongoDB lưu data dưới dạng documents (BSON - Binary JSON).

### Document Structure

```typescript
{
  _id: ObjectId("..."),
  email: "user@example.com",
  username: "testuser",
  posts: [ObjectId("..."), ObjectId("...")]
}
```

## 2. Embedded vs Referenced

### Embedded (Nested Documents)

**Use when:**
- Data nhỏ và ít thay đổi
- Thường được truy xuất cùng nhau

```typescript
{
  _id: ObjectId("..."),
  email: "user@example.com",
  address: {
    street: "123 Main St",
    city: "New York"
  }
}
```

### Referenced (ObjectId References)

**Use when:**
- Data lớn hoặc thay đổi thường xuyên
- Có thể được truy xuất độc lập

```typescript
// User document
{
  _id: ObjectId("user123"),
  email: "user@example.com"
}

// Post document
{
  _id: ObjectId("post456"),
  title: "Post Title",
  author: ObjectId("user123") // Reference
}
```

## 3. Aggregation Pipelines

Aggregation pipelines cho phép process documents qua nhiều stages.

### Example

```typescript
const results = await Post.aggregate([
  { $match: { published: true } },
  { $group: { _id: '$author', count: { $sum: 1 } } },
  { $sort: { count: -1 } }
]);
```

### Pipeline Stages

- `$match`: Filter documents
- `$group`: Group và aggregate
- `$lookup`: Join collections
- `$project`: Select fields
- `$sort`: Sort results

## 4. Indexes

### Single Field Index

```typescript
userSchema.index({ email: 1 });
```

### Compound Index

```typescript
userSchema.index({ email: 1, isActive: 1 });
```

### Text Index

```typescript
userSchema.index({ firstName: 'text', lastName: 'text' });
```

## 5. Transactions

MongoDB transactions yêu cầu replica set.

```typescript
const session = await mongoose.startSession();
session.startTransaction();

try {
  await User.create([userData], { session });
  await Post.create([postData], { session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
} finally {
  session.endSession();
}
```

---

**Next:** [12. Best Practices](12-best-practices.md)
