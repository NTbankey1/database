# 05. Performance - PostgreSQL Project

## 📋 Overview

Performance optimization cho PostgreSQL.

## ⚡ Optimization Strategies

### 1. JSONB Indexing

```sql
CREATE INDEX idx_user_metadata ON users USING GIN (metadata);
```

### 2. Array Queries

```sql
-- Find users with specific tag
SELECT * FROM users WHERE 'tag1' = ANY(tags);
```

### 3. Full-Text Search

```sql
-- Full-text search với tsvector
CREATE INDEX idx_post_content_search ON posts USING GIN (to_tsvector('english', content));
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - PostgreSQL concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










