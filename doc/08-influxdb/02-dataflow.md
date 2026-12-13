# 02. Dataflow - InfluxDB

## Data Ingestion Flow

```mermaid
sequenceDiagram
    participant Sensor
    participant App
    participant InfluxDB
    
    Sensor->>App: Sensor reading
    App->>InfluxDB: Write data point
    InfluxDB-->>App: Success
```

## Query Flow

```mermaid
sequenceDiagram
    participant App
    participant InfluxDB
    participant TimeSeries as Time-Series Data
    
    App->>InfluxDB: Flux query
    InfluxDB->>TimeSeries: Query time range
    TimeSeries-->>InfluxDB: Data points
    InfluxDB-->>App: Aggregated results
```

---

**Next:** [03. Concepts](03-concepts.md)
