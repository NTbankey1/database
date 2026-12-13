# ORM/ODM Comparison

## 📋 Overview

So sánh chi tiết giữa GORM (Go), Prisma (TypeScript), và Mongoose (TypeScript/MongoDB).

## 📊 Feature Comparison

| Feature              | GORM          | Prisma               | Mongoose      |
| -------------------- | ------------- | -------------------- | ------------- |
| Language             | Go            | TypeScript           | TypeScript    |
| Database             | SQL           | SQL                  | MongoDB       |
| Type Safety          | ✅ Go types    | ✅ Generated TS types | ✅ TypeScript  |
| Migrations           | ✅ AutoMigrate | ✅ Prisma Migrate     | ⚠️ Manual      |
| Relationships        | ✅ Preload     | ✅ Include            | ✅ Populate    |
| Raw Queries          | ✅ Supported   | ✅ Supported          | ✅ Aggregation |
| Performance          | ✅ Good        | ✅ Good               | ✅ Good        |
| Developer Experience | ✅ Good        | ✅ Excellent          | ✅ Good        |

## 🎯 When to Use

### GORM
- ✅ Go projects
- ✅ Need full control
- ✅ Complex queries

### Prisma
- ✅ TypeScript projects
- ✅ Type safety important
- ✅ Excellent DX needed

### Mongoose
- ✅ MongoDB projects
- ✅ Flexible schema
- ✅ Document model

## 🔗 Related Documents

- [Database Selection Guide](database-selection-guide.md)
- [Architecture Patterns](architecture-patterns.md)










