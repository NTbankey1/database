# 11. Real-World Scenarios - Elasticsearch Project

## 📋 Overview

Real-world scenarios với Elasticsearch.

## 🔍 E-commerce Search Use Case

### Requirements

- Product search với filters
- Faceted navigation
- Autocomplete

### Implementation

```typescript
async searchProducts(query: string, filters: ProductFilters) {
    return await esClient.search({
        index: 'products',
        body: {
            query: {
                bool: {
                    must: [{ match: { name: query } }],
                    filter: [
                        { range: { price: { gte: filters.minPrice } } },
                        { terms: { category: filters.categories } }
                    ]
                }
            },
            aggs: {
                categories: { terms: { field: 'category' } },
                price_ranges: { range: { field: 'price', ranges: [...] } }
            }
        }
    });
}
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










