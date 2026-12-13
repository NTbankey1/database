# 10. Advanced Topics - PostgreSQL Project

## 📋 Overview

Advanced PostgreSQL features.

## 🔧 Advanced Features

### 1. CTEs (Common Table Expressions)

```sql
WITH user_stats AS (
    SELECT author_id, COUNT(*) as post_count
    FROM posts
    GROUP BY author_id
)
SELECT * FROM user_stats WHERE post_count > 10;
```

### 2. Window Functions

```sql
SELECT 
    *,
    ROW_NUMBER() OVER (ORDER BY created_at DESC) as row_num
FROM users;
```

### 3. Materialized Views

```sql
CREATE MATERIALIZED VIEW user_post_stats AS
SELECT u.id, u.email, COUNT(p.id) as post_count
FROM users u
LEFT JOIN posts p ON u.id = p.author_id
GROUP BY u.id;
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










