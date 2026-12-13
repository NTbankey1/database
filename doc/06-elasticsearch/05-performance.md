# 05. Performance - Elasticsearch Project

## 📋 Overview

Performance optimization cho Elasticsearch.

## ⚡ Optimization Strategies

### 1. Index Design

```typescript
await esClient.indices.create({
    index: 'articles',
    body: {
        mappings: {
            properties: {
                title: { type: 'text', analyzer: 'standard' },
                content: { type: 'text' }
            }
        }
    }
});
```

### 2. Query Optimization

- Use filters instead of queries when possible
- Limit result size
- Use scroll API for large datasets

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Elasticsearch concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










