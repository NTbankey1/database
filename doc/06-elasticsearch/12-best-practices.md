# 12. Best Practices - Elasticsearch

## 1. Index Design

### ✅ DO: Use Appropriate Mappings

```json
{
  "mappings": {
    "properties": {
      "title": { "type": "text" },
      "category": { "type": "keyword" }
    }
  }
}
```

## 2. Query Optimization

### ✅ DO: Use Filters for Exact Matches

```json
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "published": true } }
      ]
    }
  }
}
```

## 3. Performance

### ✅ DO: Use Bulk API for Multiple Documents

```typescript
await client.bulk({
  body: [
    { index: { _index: 'posts', _id: '1' } },
    { title: 'Post 1' },
    { index: { _index: 'posts', _id: '2' } },
    { title: 'Post 2' }
  ]
});
```

---

**Previous:** [03. Concepts](03-concepts.md)
