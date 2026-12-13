# 10. Advanced Topics - Vector DB Project

## 📋 Overview

Advanced Vector DB features.

## 🔧 Advanced Features

### 1. Hybrid Search

```python
# Vector search + keyword search
vector_results = client.search(query_vector=embedding, limit=10)
keyword_results = client.scroll(
    filter=Filter(
        must=[FieldCondition(key="text", match=MatchText(text=query))]
    )
)
```

### 2. RAG Patterns

```python
# Retrieve relevant documents
docs = await vector_service.semantic_search(query, limit=5)

# Generate context
context = "\n".join([doc["text"] for doc in docs])

# Use with LLM
response = llm.generate(f"Context: {context}\nQuestion: {query}")
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










