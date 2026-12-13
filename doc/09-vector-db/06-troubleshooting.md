# 06. Troubleshooting - Vector DB Project

## 📋 Overview

Troubleshooting guide cho Vector DB project.

## 🔍 Common Issues

### 1. Embedding Dimension Mismatch

**Solution**: Ensure consistent embedding model

```python
vector_size = model.get_sentence_embedding_dimension()
# Use same size for collection
```

### 2. Low Similarity Scores

**Solution**: Check embedding quality và similarity threshold

```python
results = client.search(
    query_vector=query_vector,
    score_threshold=0.5  # Minimum similarity
)
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










