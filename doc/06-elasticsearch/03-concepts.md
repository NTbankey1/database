# 03. Concepts - Elasticsearch

## 1. Inverted Index

Inverted index maps terms to documents containing those terms.

### Example

**Documents:**
- Doc 1: "Elasticsearch is fast"
- Doc 2: "Elasticsearch is powerful"

**Inverted Index:**
```
elasticsearch -> [Doc1, Doc2]
is -> [Doc1, Doc2]
fast -> [Doc1]
powerful -> [Doc2]
```

## 2. Analyzers

Analyzers process text before indexing.

### Standard Analyzer

```json
{
  "analyzer": "standard",
  "text": "Elasticsearch is FAST!"
}
// Tokens: ["elasticsearch", "is", "fast"]
```

## 3. Query Types

### Match Query

```json
{
  "query": {
    "match": {
      "title": "elasticsearch"
    }
  }
}
```

### Bool Query

```json
{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "elasticsearch" } }
      ],
      "filter": [
        { "term": { "published": true } }
      ]
    }
  }
}
```

## 4. Aggregations

```json
{
  "aggs": {
    "by_category": {
      "terms": {
        "field": "category"
      }
    }
  }
}
```

---

**Next:** [12. Best Practices](12-best-practices.md)
