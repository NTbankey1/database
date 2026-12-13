# 09. Deployment - InfluxDB Project

## 📋 Overview

Deployment guide cho InfluxDB project.

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
services:
  influxdb:
    image: influxdb:2.7
    environment:
      DOCKER_INFLUXDB_INIT_MODE: setup
      DOCKER_INFLUXDB_INIT_USERNAME: admin
      DOCKER_INFLUXDB_INIT_PASSWORD: password
    ports:
      - "8086:8086"
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










