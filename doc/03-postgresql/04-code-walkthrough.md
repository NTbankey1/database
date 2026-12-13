# 04. Code Walkthrough - PostgreSQL Project

## 📋 Overview

Phân tích code của PostgreSQL project với Prisma và TypeScript.

## 📁 Key Files

### schema.prisma

PostgreSQL-specific features:

```prisma
model User {
  // JSONB field
  metadata Json? @default("{}")
  
  // Array field
  tags String[]
  
  // GIN index cho array search
  @@index([tags(ops: Raw("gin_trgm_ops"))], type: Gin)
}
```

**PostgreSQL Features**:
- JSONB cho flexible data
- Arrays cho tags
- GIN indexes cho full-text search

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - PostgreSQL concepts










