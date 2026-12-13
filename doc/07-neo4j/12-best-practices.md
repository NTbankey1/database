# 12. Best Practices - Neo4j

## 1. Graph Modeling

### ✅ DO: Use Labels Effectively

```cypher
CREATE (u:User:Person {name: 'Alice'})
```

### ✅ DO: Index Properties Used in WHERE Clauses

```cypher
CREATE INDEX ON :User(id);
```

## 2. Query Optimization

### ✅ DO: Limit Path Depth

```cypher
MATCH (u:User {id: '1'})-[:FOLLOWS*1..3]->(follower:User)
RETURN follower
```

---

**Previous:** [03. Concepts](03-concepts.md)
