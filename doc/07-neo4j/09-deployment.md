# 09. Deployment - Neo4j Project

## 📋 Overview

Deployment guide cho Neo4j project.

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
services:
  neo4j:
    image: neo4j:5
    environment:
      NEO4J_AUTH: neo4j/password
    ports:
      - "7474:7474"
      - "7687:7687"
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










