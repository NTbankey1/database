# 03. Concepts - Vector Database

## 1. Vector Embeddings

Embeddings convert text thành numerical vectors.

### Example

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-MiniLM-L6-v2')
embedding = model.encode("Machine learning is fascinating")
# Returns: [0.123, -0.456, 0.789, ...] (384 dimensions)
```

## 2. Cosine Similarity

Cosine similarity measures angle between vectors.

### Formula

```
similarity = (A · B) / (||A|| * ||B||)
```

### Range

- 1.0: Identical vectors
- 0.0: Orthogonal vectors
- -1.0: Opposite vectors

## 3. Semantic Search

```python
# Query
query_embedding = model.encode("What is AI?")

# Search
results = qdrant_client.search(
    collection_name="documents",
    query_vector=query_embedding,
    limit=5
)
```

## 4. RAG (Retrieval-Augmented Generation)

```mermaid
graph LR
    Query[User Query] --> Embed[Embed Query]
    Embed --> Search[Vector Search]
    Search --> Retrieve[Retrieve Documents]
    Retrieve --> LLM[LLM with Context]
    LLM --> Answer[Answer]
```

---

**Next:** [12. Best Practices](12-best-practices.md)
