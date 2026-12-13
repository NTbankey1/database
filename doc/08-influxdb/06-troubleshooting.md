# 06. Troubleshooting - InfluxDB Project

## 📋 Overview

Troubleshooting guide cho InfluxDB project.

## 🔍 Common Issues

### 1. Query Timeout

**Solution**: Optimize Flux queries

```flux
// ✅ Good: Use range limits
from(bucket: "bucket")
    |> range(start: -1h)
    |> limit(n: 100)

// ❌ Bad: No limits
from(bucket: "bucket")
    |> range(start: -30d)
```

### 2. Memory Issues

**Solution**: Use downsampling và retention policies

## 🔗 Related Documents

- [05. Performance](05-performance.md) - Performance
- [10. Advanced Topics](10-advanced-topics.md) - Advanced topics










