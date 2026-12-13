# 06. Troubleshooting - Neo4j Project

## 📋 Overview

Troubleshooting guide cho Neo4j project.

## 🔍 Common Issues

### 1. Query Timeout

**Solution**: Optimize Cypher queries

```cypher
// ✅ Good: Use indexes
MATCH (u:User {email: $email})
RETURN u

// ❌ Bad: Full scan
MATCH (u:User)
WHERE u.email = $email
RETURN u
```

### 2. Memory Issues

**Solution**: Limit result size

```cypher
MATCH (u:User)-[:FOLLOWS*1..3]->(follower)
RETURN u, follower
LIMIT 100
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










