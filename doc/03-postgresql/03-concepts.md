# 03. Concepts - PostgreSQL

## 1. JSONB

JSONB là binary format của JSON trong PostgreSQL, cho phép efficient storage và querying.

### Benefits

- **Indexing**: Có thể tạo indexes trên JSONB fields
- **Querying**: Query nested JSON data
- **Performance**: Faster than JSON type

### Example

```typescript
// Store JSON data
await prisma.user.create({
  data: {
    email: 'user@example.com',
    metadata: {
      preferences: { theme: 'dark' },
      settings: { notifications: true }
    }
  }
});

// Query JSONB
const users = await prisma.$queryRaw`
  SELECT * FROM users
  WHERE metadata->>'theme' = 'dark'
`;
```

## 2. Array Fields

PostgreSQL hỗ trợ native array types.

### Example

```prisma
model Post {
  tags String[]
}
```

```typescript
await prisma.post.create({
  data: {
    title: 'Post',
    tags: ['tech', 'programming', 'typescript']
  }
});
```

## 3. Full-text Search

PostgreSQL cung cấp powerful full-text search capabilities.

### Example

```typescript
const results = await prisma.$queryRaw`
  SELECT *, ts_rank(to_tsvector('english', content), query) as rank
  FROM posts, to_tsquery('english', ${searchTerm}) query
  WHERE to_tsvector('english', content) @@ query
  ORDER BY rank DESC
`;
```

## 4. CTEs (Common Table Expressions)

CTEs cho phép tạo temporary named result sets.

### Example

```typescript
const results = await prisma.$queryRaw`
  WITH user_stats AS (
    SELECT authorId, COUNT(*) as post_count
    FROM posts
    GROUP BY authorId
  )
  SELECT u.*, us.post_count
  FROM users u
  JOIN user_stats us ON u.id = us.authorId
`;
```

## 5. Window Functions

Window functions cho phép perform calculations across rows.

### Example

```typescript
const results = await prisma.$queryRaw`
  SELECT 
    id,
    title,
    viewCount,
    ROW_NUMBER() OVER (ORDER BY viewCount DESC) as rank
  FROM posts
`;
```

---

**Next:** [12. Best Practices](12-best-practices.md)
