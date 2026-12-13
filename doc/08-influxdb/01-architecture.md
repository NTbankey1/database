# 01. Architecture - InfluxDB

## Overview

InfluxDB là time-series database được thiết kế để lưu trữ và query time-stamped data, ideal cho IoT, monitoring, và analytics.

## Architecture

```mermaid
graph TB
    App[Application] --> InfluxDB[InfluxDB]
    InfluxDB --> TimeSeries[(Time-Series Data)]
    
    style InfluxDB fill:#22ADF6
```

## Key Concepts

- **Measurement**: Table-like container
- **Tags**: Indexed metadata
- **Fields**: Actual data values
- **Timestamp**: Time of data point
- **Retention Policy**: Data retention rules

---

**Next:** [02. Dataflow](02-dataflow.md)
