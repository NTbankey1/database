# 04. Code Walkthrough - InfluxDB Project

## 📋 Overview

Phân tích code của InfluxDB project với TypeScript.

## 📁 Key Files

### timeSeriesService.ts

```typescript
export class TimeSeriesService {
    async writeSensorData(deviceId: string, location: string, temperature: number, humidity: number) {
        const writeApi = getWriteApi();
        const point = new Point('sensor_data')
            .tag('device_id', deviceId)
            .tag('location', location)
            .floatField('temperature', temperature)
            .floatField('humidity', humidity)
            .timestamp(new Date());
        
        writeApi.writePoint(point);
        await writeApi.flush();
    }
    
    async getLatestReadings(limit: number = 10) {
        const query = `
            from(bucket: "${bucket}")
                |> range(start: -1h)
                |> filter(fn: (r) => r._measurement == "sensor_data")
                |> limit(n: ${limit})
        `;
        return await queryApi.queryRows(query);
    }
}
```

**InfluxDB Features**:
- Time-series data points
- Tags và Fields
- Flux queries
- Aggregations

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - InfluxDB concepts










