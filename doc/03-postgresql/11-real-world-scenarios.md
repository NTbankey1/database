# 11. Real-World Scenarios - PostgreSQL Project

## 📋 Overview

Real-world scenarios với PostgreSQL features.

## 📊 Analytics Use Case

### Requirements

- Complex aggregations
- Time-series analysis
- JSONB data queries

### Implementation

```typescript
// Analytics với JSONB
const analytics = await prisma.$queryRaw`
    SELECT 
        metadata->>'source' as source,
        COUNT(*) as count
    FROM users
    WHERE metadata->>'source' IS NOT NULL
    GROUP BY metadata->>'source'
`;
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










