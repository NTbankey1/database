# 09. Deployment - MySQL TypeScript Project

## 📋 Overview

Deployment guide cho MySQL TypeScript project.

## 🐳 Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate

EXPOSE 3000
CMD ["npm", "start"]
```

### Production Migrations

```bash
npx prisma migrate deploy
```

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [12. Best Practices](12-best-practices.md) - Best practices










