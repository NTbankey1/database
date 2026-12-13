# 09. Deployment - MySQL Go Project

## 📋 Overview

Tài liệu này hướng dẫn deploy MySQL Go project lên production, bao gồm configuration, monitoring, và maintenance.

## 🎯 Learning Objectives

Sau khi đọc tài liệu này, bạn sẽ:

- ✅ Biết cách configure production environment
- ✅ Hiểu deployment strategies
- ✅ Biết cách setup monitoring
- ✅ Hiểu backup và recovery procedures

## 📚 Prerequisites

- Đã đọc các documents trước
- Kiến thức về deployment
- Hiểu về Docker và containers

## ⚙️ Production Configuration

### Environment Variables

```bash
# .env.production
DB_HOST=mysql.production.com
DB_PORT=3306
DB_USER=app_user
DB_PASSWORD=secure_password_here
DB_NAME=production_db
PORT=8080
GIN_MODE=release
LOG_LEVEL=info
```

### Database Configuration

```go
// Production database settings
sqlDB.SetMaxOpenConns(50)        // Increase for production
sqlDB.SetMaxIdleConns(10)
sqlDB.SetConnMaxLifetime(30 * time.Minute)
```

## 🐳 Docker Deployment

### Dockerfile

```dockerfile
FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN go build -o api cmd/api/main.go

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/

COPY --from=builder /app/api .
EXPOSE 8080

CMD ["./api"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8080:8080"
    environment:
      - DB_HOST=mysql
      - DB_PORT=3306
      - DB_USER=app_user
      - DB_PASSWORD=password
      - DB_NAME=app_db
    depends_on:
      - mysql
  
  mysql:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=rootpassword
      - MYSQL_DATABASE=app_db
      - MYSQL_USER=app_user
      - MYSQL_PASSWORD=password
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

volumes:
  mysql_data:
```

## 📊 Monitoring

### Health Check Endpoint

```go
// router/router.go
router.GET("/health", func(c *gin.Context) {
    // Check database connection
    sqlDB, err := database.DB.DB()
    if err != nil {
        c.JSON(503, gin.H{"status": "unhealthy", "error": "database connection failed"})
        return
    }
    
    if err := sqlDB.Ping(); err != nil {
        c.JSON(503, gin.H{"status": "unhealthy", "error": "database ping failed"})
        return
    }
    
    c.JSON(200, gin.H{"status": "healthy"})
})
```

### Prometheus Metrics

```go
import "github.com/prometheus/client_golang/prometheus"

var (
    httpRequestsTotal = prometheus.NewCounterVec(
        prometheus.CounterOpts{
            Name: "http_requests_total",
            Help: "Total number of HTTP requests",
        },
        []string{"method", "endpoint", "status"},
    )
)

func init() {
    prometheus.MustRegister(httpRequestsTotal)
}
```

## 💾 Backup Strategy

### Database Backup

```bash
# Backup script
#!/bin/bash
mysqldump -u app_user -p app_db > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Automated Backups

```bash
# Cron job for daily backups
0 2 * * * /path/to/backup.sh
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance optimization
- [06. Troubleshooting](06-troubleshooting.md) - Production issues
- [12. Best Practices](12-best-practices.md) - Deployment best practices

## 📚 References

- [Docker Documentation](https://docs.docker.com/)
- [Prometheus](https://prometheus.io/docs/)
- [MySQL Backup](https://dev.mysql.com/doc/refman/8.0/en/backup-and-recovery.html)










