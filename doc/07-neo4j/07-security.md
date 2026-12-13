# 07. Security - Neo4j Project

## 📋 Overview

Security best practices cho Neo4j.

## 🔒 Security Features

### 1. Authentication

```typescript
const driver = neo4j.driver(
    uri,
    neo4j.auth.basic(username, password)
);
```

### 2. Parameterized Queries

Always use parameters:

```cypher
// ✅ Safe
MATCH (u:User {email: $email})
RETURN u

// ❌ Unsafe
MATCH (u:User {email: '${email}'})
RETURN u
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices










