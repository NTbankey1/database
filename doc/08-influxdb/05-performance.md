# 05. Performance - InfluxDB Project

## 📋 Overview

Performance optimization cho InfluxDB.

## ⚡ Optimization Strategies

### 1. Tag Design

```typescript
// ✅ Good: Tags for filtering
.tag('device_id', deviceId)
.tag('location', location)

// ❌ Bad: Fields for filtering
.floatField('device_id', deviceId)
```

### 2. Batch Writes

```typescript
readings.forEach(reading => {
    writeApi.writePoint(point);
});
await writeApi.flush(); // Single flush
```

### 3. Downsampling

Use continuous queries để downsample data.

## 🔗 Related Documents

- [03. Concepts](03-concepts.md) - InfluxDB concepts
- [10. Advanced Topics](10-advanced-topics.md) - Advanced optimization










