# 02. Dataflow - Neo4j

## Graph Query Flow

```mermaid
sequenceDiagram
    participant App
    participant Neo4j
    participant Graph as Graph Database
    
    App->>Neo4j: Cypher query
    Neo4j->>Graph: Traverse graph
    Graph-->>Neo4j: Nodes và relationships
    Neo4j-->>App: Results
```

## Traversal Flow

```mermaid
graph LR
    Start[Start Node] -->|FOLLOWS| Node1[Node 1]
    Node1 -->|FOLLOWS| Node2[Node 2]
    Node2 -->|FOLLOWS| Node3[Node 3]
```

---

**Next:** [03. Concepts](03-concepts.md)
