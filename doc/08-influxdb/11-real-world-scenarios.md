# 11. Real-World Scenarios - InfluxDB Project

## 📋 Overview

Real-world scenarios với InfluxDB.

## 📡 IoT Monitoring Use Case

### Requirements

- Sensor data ingestion
- Real-time monitoring
- Historical analysis

### Implementation

```typescript
// Write sensor data
await timeSeriesService.writeSensorData(
    'sensor01',
    'living-room',
    22.5,
    65.0
);

// Query average temperature
const avgTemp = await timeSeriesService.getAverageTemperature(
    'sensor01',
    '-24h'
);
```

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture patterns
- [10. Advanced Topics](10-advanced-topics.md) - Advanced features










