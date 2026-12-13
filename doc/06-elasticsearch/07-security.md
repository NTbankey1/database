# 07. Security - Elasticsearch Project

## 📋 Overview

Security best practices cho Elasticsearch.

## 🔒 Security Features

### 1. Authentication

```typescript
const esClient = new Client({
    node: process.env.ES_NODE,
    auth: {
        username: process.env.ES_USER,
        password: process.env.ES_PASSWORD
    }
});
```

### 2. TLS/SSL

```typescript
const esClient = new Client({
    node: process.env.ES_NODE,
    ssl: { rejectUnauthorized: true }
});
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Concepts
- [12. Best Practices](12-best-practices.md) - Best practices










