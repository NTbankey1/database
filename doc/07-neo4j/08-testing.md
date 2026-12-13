# 08. Testing - Neo4j Project

## 📋 Overview

Testing strategies cho Neo4j project.

## 🧪 Test Setup

### Test Database

```typescript
const testDriver = neo4j.driver(
    'bolt://localhost:7687',
    neo4j.auth.basic('neo4j', 'test-password')
);
```

## 🔗 Related Documents

- [04. Code Walkthrough](04-code-walkthrough.md) - Code structure
- [12. Best Practices](12-best-practices.md) - Best practices










