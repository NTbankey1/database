# 03. Concepts - InfluxDB

## 1. Data Model

### Line Protocol

```
measurement,tag1=value1,tag2=value2 field1=value1,field2=value2 timestamp
```

### Example

```
temperature,location=living-room,device=sensor01 value=22.5 1609459200000000000
```

## 2. Flux Query Language

### Basic Query

```flux
from(bucket: "sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "temperature")
```

### Aggregation

```flux
from(bucket: "sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "temperature")
  |> aggregateWindow(every: 5m, fn: mean)
```

## 3. Retention Policies

```flux
CREATE RETENTION POLICY "one_year" ON "sensors"
DURATION 365d REPLICATION 1
```

---

**Next:** [12. Best Practices](12-best-practices.md)
