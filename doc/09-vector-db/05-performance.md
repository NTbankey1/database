# 05. Performance - Vector DB Project

## 📋 Overview

Performance optimization cho Vector DB.

## ⚡ Optimization Strategies

### 1. Vector Indexing

```python
# HNSW index for fast similarity search
client.create_collection(
    collection_name=COLLECTION_NAME,
    vectors_config=VectorParams(
        size=384,  # Embedding dimension
        distance=Distance.COSINE
    )
)
```

### 2. Batch Operations

```python
# Batch insert
points = [PointStruct(...) for doc in documents]
client.upsert(collection_name=COLLECTION_NAME, points=points)
```

### 3. Filter Optimization

Use metadata filters để reduce search space.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Vector DB concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










