# 06. Troubleshooting - Elasticsearch Project

## 📋 Overview

Troubleshooting guide cho Elasticsearch project.

## 🔍 Common Issues

### 1. Index Not Found

**Solution**: Create index first

```typescript
await esClient.indices.create({ index: INDEX_NAME });
```

### 2. Mapping Errors

**Solution**: Check field types in mapping

### 3. Query Timeout

**Solution**: Increase timeout

```typescript
await esClient.search({
    index: INDEX_NAME,
    body: query,
    timeout: '30s'
});
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










