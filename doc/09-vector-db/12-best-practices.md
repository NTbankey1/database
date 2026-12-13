# 12. Best Practices - Vector Database

## 1. Embedding Models

### ✅ DO: Choose Appropriate Model Size

```python
# ✅ Good: Balance between quality and speed
model = SentenceTransformer('all-MiniLM-L6-v2')  # 384 dimensions
```

## 2. Index Configuration

### ✅ DO: Use HNSW Index for Fast Search

```python
qdrant_client.create_collection(
    collection_name="documents",
    vectors_config=VectorParams(
        size=384,
        distance=Distance.COSINE
    ),
    hnsw_config=HnswConfigDiff(
        m=16,
        ef_construct=100
    )
)
```

## 3. Hybrid Search

### ✅ DO: Combine Vector và Keyword Search

```python
# Vector search
vector_results = qdrant_client.search(...)

# Keyword search
keyword_results = elasticsearch.search(...)

# Combine results
combined_results = merge_results(vector_results, keyword_results)
```

---

**Previous:** [03. Concepts](03-concepts.md)
