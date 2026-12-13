# 11. Real-World Scenarios - Neo4j Project

## 📋 Overview

Real-world scenarios với Neo4j.

## 👥 Social Network Use Case

### Requirements

- User relationships
- Friend recommendations
- Content feed

### Implementation

```cypher
// Friend recommendations
MATCH (u:User {id: $userId})-[:FOLLOWS]->(f:User)-[:FOLLOWS]->(recommended:User)
WHERE NOT (u)-[:FOLLOWS]->(recommended)
RETURN recommended, count(*) as mutualFriends
ORDER BY mutualFriends DESC
LIMIT 10
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










