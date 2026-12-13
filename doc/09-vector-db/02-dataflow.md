# 02. Dataflow - Vector Database

## Document Indexing Flow

```mermaid
sequenceDiagram
    participant App
    participant Model as Embedding Model
    participant Qdrant
    
    App->>Model: Document text
    Model->>Model: Generate embedding
    Model->>Qdrant: Store vector + metadata
    Qdrant-->>App: Success
```

## Semantic Search Flow

```mermaid
sequenceDiagram
    participant App
    participant Model as Embedding Model
    participant Qdrant
    
    App->>Model: Query text
    Model->>Model: Generate query embedding
    Model->>Qdrant: Similarity search
    Qdrant-->>App: Similar documents
```

---

**Next:** [03. Concepts](03-concepts.md)
