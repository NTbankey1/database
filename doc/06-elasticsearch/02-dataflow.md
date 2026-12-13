# 02. Dataflow - Elasticsearch

## Document Indexing Flow

```mermaid
sequenceDiagram
    participant App
    participant ES as Elasticsearch
    participant Analyzer
    participant Index as Inverted Index
    
    App->>ES: Index document
    ES->>Analyzer: Analyze text
    Analyzer->>Index: Store tokens
    ES-->>App: Success
```

## Search Query Flow

```mermaid
sequenceDiagram
    participant App
    participant ES as Elasticsearch
    participant Index as Inverted Index
    
    App->>ES: Search query
    ES->>Index: Lookup tokens
    Index-->>ES: Matching documents
    ES->>ES: Score và rank
    ES-->>App: Ranked results
```

---

**Next:** [03. Concepts](03-concepts.md)
