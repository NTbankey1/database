# 01. Architecture - PostgreSQL với Prisma

## Overview

Dự án PostgreSQL sử dụng Prisma với các tính năng đặc biệt của PostgreSQL như JSONB, Arrays, Full-text search, CTEs, và Window functions.

## Key Features

- **JSONB Support**: Store và query JSON data
- **Array Fields**: Native array support
- **Full-text Search**: Advanced text search capabilities
- **CTEs**: Common Table Expressions
- **Window Functions**: Advanced analytics

## Architecture

```mermaid
graph TB
    Client --> Express
    Express --> Controller
    Controller --> Service
    Service --> Prisma
    Prisma --> PostgreSQL[(PostgreSQL)]
    
    style PostgreSQL fill:#336791
```

## PostgreSQL-Specific Features

### JSONB Fields

```prisma
model User {
  id       Int    @id
  email    String
  metadata Json?  // JSONB field
}
```

### Array Fields

```prisma
model Post {
  id    Int      @id
  title String
  tags  String[] // Array field
}
```

### Full-text Search

```typescript
const posts = await prisma.$queryRaw`
  SELECT * FROM posts
  WHERE to_tsvector('english', title || ' ' || content) 
  @@ to_tsquery('english', ${searchTerm})
`;
```

---

**Next:** [02. Dataflow](02-dataflow.md)
