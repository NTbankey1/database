# 01. Architecture - Vector Database (Qdrant)

## Overview

Vector databases lưu trữ và query high-dimensional vectors, được sử dụng cho semantic search, recommendations, và AI applications.

## Architecture

```mermaid
graph TB
    App[Application] --> Embed[Embedding Model]
    Embed --> Vector[Vector Embedding]
    Vector --> Qdrant[Qdrant]
    Qdrant --> Vectors[(Vector Store)]
    
    style Qdrant fill:#FF6B6B
```

## Key Concepts

- **Embeddings**: Vector representations of data
- **Similarity Search**: Find similar vectors
- **Cosine Similarity**: Measure vector similarity
- **RAG**: Retrieval-Augmented Generation

---

**Next:** [02. Dataflow](02-dataflow.md)
