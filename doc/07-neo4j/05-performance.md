# 05. Performance - Neo4j Project

## 📋 Overview

Performance optimization cho Neo4j.

## ⚡ Optimization Strategies

### 1. Indexes

```cypher
CREATE INDEX user_id_index FOR (u:User) ON (u.id);
CREATE INDEX user_email_index FOR (u:User) ON (u.email);
```

### 2. Query Optimization

- Use specific labels
- Limit traversal depth
- Use WHERE clauses early

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Neo4j concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










