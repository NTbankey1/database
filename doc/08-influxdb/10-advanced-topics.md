# 10. Advanced Topics - InfluxDB Project

## 📋 Overview

Advanced InfluxDB features.

## 🔧 Advanced Features

### 1. Continuous Queries

```flux
option task = {name: "downsample", every: 1h}

from(bucket: "raw")
    |> range(start: -1h)
    |> aggregateWindow(every: 5m, fn: mean)
    |> to(bucket: "downsampled")
```

### 2. Retention Policies

```typescript
await influxDB.bucketsApi.createBucket({
    name: 'sensor_data',
    retentionRules: [{
        everySeconds: 2592000, // 30 days
        type: 'expire'
    }]
});
```

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - Basic concepts
- [05. Performance](05-performance.md) - Performance optimization










