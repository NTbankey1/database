# 09. Deployment - Elasticsearch Project

## 📋 Overview

Deployment guide cho Elasticsearch project.

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
    ports:
      - "9200:9200"
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










