# 01. Architecture - Neo4j

## Overview

Neo4j là graph database lưu trữ data dưới dạng nodes và relationships, ideal cho social networks, recommendations, và relationship analysis.

## Architecture

```mermaid
graph TB
    App[Application] --> Neo4j[Neo4j]
    Neo4j --> Nodes[(Nodes)]
    Neo4j --> Relationships[Relationships]
    
    style Neo4j fill:#008CC1
```

## Key Concepts

- **Nodes**: Entities (User, Post)
- **Relationships**: Connections between nodes (FOLLOWS, LIKES)
- **Cypher**: Query language for Neo4j
- **Graph Traversal**: Navigate relationships

---

**Next:** [02. Dataflow](02-dataflow.md)
