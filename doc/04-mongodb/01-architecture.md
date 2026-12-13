# 01. Architecture - MongoDB với Mongoose

## Overview

Dự án MongoDB sử dụng Mongoose ODM (Object Document Mapper) với document model, schema validation, và aggregation pipelines.

## Architecture

```mermaid
graph TB
    Client --> Express
    Express --> Controller
    Controller --> Service
    Service --> Mongoose
    Mongoose --> MongoDB[(MongoDB)]
    
    style MongoDB fill:#4DB33D
```

## Document Model

MongoDB lưu data dưới dạng documents (JSON-like), không phải tables.

### Schema Design

```typescript
const userSchema = new Schema({
  email: { type: String, required: true, unique: true },
  username: { type: String, required: true },
  posts: [{ type: Schema.Types.ObjectId, ref: 'Post' }]
});
```

## Key Concepts

- **Embedded vs Referenced**: Khi nào embed, khi nào reference
- **Aggregation Pipelines**: Complex data processing
- **Indexes**: Single và compound indexes
- **Transactions**: ACID operations với replica sets

---

**Next:** [02. Dataflow](02-dataflow.md)
