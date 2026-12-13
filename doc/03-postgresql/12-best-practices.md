# 12. Best Practices - PostgreSQL

## 1. JSONB Best Practices

### ✅ DO: Use JSONB Instead of JSON

```prisma
// ✅ Good: JSONB for better performance
metadata Json? // Stored as JSONB
```

### ✅ DO: Create Indexes on JSONB Fields

```sql
CREATE INDEX idx_user_metadata ON users USING GIN (metadata);
```

## 2. Array Best Practices

### ✅ DO: Use Arrays for Related Data

```prisma
// ✅ Good: Use arrays for tags
tags String[]
```

## 3. Full-text Search Best Practices

### ✅ DO: Create Text Search Indexes

```sql
CREATE INDEX idx_post_content_search ON posts 
USING GIN(to_tsvector('english', title || ' ' || content));
```

## 4. Performance Best Practices

### ✅ DO: Use EXPLAIN ANALYZE

```sql
EXPLAIN ANALYZE SELECT * FROM users WHERE email = 'test@example.com';
```

---

**Previous:** [03. Concepts](03-concepts.md)
