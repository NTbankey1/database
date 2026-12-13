# 10. Advanced Topics - Neo4j Project

## 📋 Overview

Advanced Neo4j features.

## 🔧 Advanced Features

### 1. Graph Algorithms

```cypher
// Shortest path
MATCH path = shortestPath(
    (start:User {id: $startId})-[*..10]-(end:User {id: $endId})
)
RETURN path
```

### 2. APOC Procedures

```cypher
CALL apoc.path.subgraphNodes(startNode, {
    relationshipFilter: 'FOLLOWS>',
    minLevel: 1,
    maxLevel: 3
})
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










