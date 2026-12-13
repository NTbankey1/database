# 09. Deployment - Redis Project

## 📋 Overview

Deployment guide cho Redis project.

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --requirepass password
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










