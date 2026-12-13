# 06. Troubleshooting - PostgreSQL Project

## 📋 Overview

Troubleshooting guide cho PostgreSQL project.

## 🔍 Common Issues

### 1. JSONB Query Errors

**Solution**: Use proper JSONB operators

```sql
-- ✅ Correct
SELECT * FROM users WHERE metadata->>'key' = 'value';

-- ❌ Wrong
SELECT * FROM users WHERE metadata->'key' = 'value';
```

### 2. Array Index Issues

**Solution**: Create GIN index

```sql
CREATE INDEX idx_user_tags ON users USING GIN (tags);
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










