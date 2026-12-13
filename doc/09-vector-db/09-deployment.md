# 09. Deployment - Vector DB Project

## 📋 Overview

Deployment guide cho Vector DB project.

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
services:
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
      - "6334:6334"
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










