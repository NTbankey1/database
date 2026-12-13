# 07. Security - PostgreSQL Project

## 📋 Overview

Security best practices cho PostgreSQL.

## 🔒 Security Features

### 1. Row-Level Security

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_policy ON users
    FOR SELECT
    USING (current_user = email);
```

### 2. Encryption

PostgreSQL supports encryption at rest và in transit.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices










