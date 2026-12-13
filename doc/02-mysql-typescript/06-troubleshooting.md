# 06. Troubleshooting - MySQL TypeScript Project

## 📋 Overview

Troubleshooting guide cho MySQL TypeScript project với Prisma.

## 🔍 Common Issues

### 1. Prisma Client Connection Issues

**Symptoms**: Connection pool exhaustion

**Solution**: Check singleton pattern implementation

### 2. Migration Conflicts

**Symptoms**: Migration errors

**Solution**: Reset và reapply migrations

```bash
npx prisma migrate reset
npx prisma migrate dev
```

### 3. Type Errors

**Symptoms**: TypeScript compilation errors

**Solution**: Regenerate Prisma Client

```bash
npx prisma generate
```

## 🔗 Related Documents

- [02. Dataflow](02-dataflow.md) - Data flow
- [05. Performance](05-performance.md) - Performance










