# 04. Code Walkthrough - Elasticsearch Project

## 📋 Overview

Phân tích code của Elasticsearch project với TypeScript.

## 📁 Key Files

### searchService.ts

```typescript
export class SearchService {
    async search(params: SearchQuery): Promise<SearchResult> {
        const { query, tags, category, from = 0, size = 10 } = params;
        
        const searchBody = {
            query: {
                bool: {
                    must: [{
                        multi_match: {
                            query,
                            fields: ['title^3', 'content'],
                            fuzziness: 'AUTO',
                        }
                    }],
                    filter: tags ? [{ terms: { tags } }] : []
                }
            },
            highlight: {
                fields: { title: {}, content: {} }
            }
        };
        
        return await esClient.search({ index: INDEX_NAME, body: searchBody });
    }
}
```

**Elasticsearch Features**:
- Full-text search
- Highlighting
- Aggregations
- Faceted search

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - Elasticsearch concepts










