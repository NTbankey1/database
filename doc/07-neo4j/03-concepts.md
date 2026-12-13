# 03. Concepts - Neo4j

## 1. Graph Model

### Nodes

```cypher
CREATE (u:User {id: '1', name: 'Alice'})
```

### Relationships

```cypher
CREATE (u1:User {id: '1'})-[:FOLLOWS]->(u2:User {id: '2'})
```

## 2. Cypher Queries

### Match Pattern

```cypher
MATCH (u:User {id: '1'})-[:FOLLOWS]->(follower:User)
RETURN follower
```

### Shortest Path

```cypher
MATCH path = shortestPath(
  (u1:User {id: '1'})-[*]-(u2:User {id: '5'})
)
RETURN path
```

## 3. Recommendations

### Friend Recommendations

```cypher
MATCH (u:User {id: '1'})-[:FOLLOWS]->(f:User)<-[:FOLLOWS]-(recommended:User)
WHERE NOT (u)-[:FOLLOWS]->(recommended)
RETURN recommended, COUNT(*) as mutualFriends
ORDER BY mutualFriends DESC
LIMIT 5
```

---

**Next:** [12. Best Practices](12-best-practices.md)
