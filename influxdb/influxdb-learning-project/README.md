# ⏱️ InfluxDB Time-Series Database Learning Project

Dự án học tập InfluxDB với TypeScript, Express, và Grafana.

## 🎯 Mục Đích

Học các tính năng của InfluxDB:  
- Time-series data storage
- IoT sensor data monitoring
- Aggregations và downsampling
- Flux query language
- Retention policies
- Grafana dashboard integration

## 🚀 Cài Đặt

```bash
npm install
cp .env.example .env
docker-compose up -d
npm run dev
```

Server: `http://localhost:3002`  
InfluxDB UI: `http://localhost:8086`  
Grafana: `http://localhost:3003`

## 🔗 API Endpoints

**Write Sensor Data**
```bash
POST /api/sensor-data
{
  "deviceId": "sensor01",
  "location": "living-room",
  "temperature": 22.5,
  "humidity": 65.0
}
```

**Bulk Write**
```bash
POST /api/sensor-data/bulk
{
  "readings": [
    {"deviceId": "sensor01", "location": "room1", "temperature": 22.5, "humidity": 65},
    {"deviceId": "sensor02", "location": "room2", "temperature": 23.1, "humidity": 60}
  ]
}
```

**Get Latest Readings**
```bash
GET /api/sensor-data/latest?limit=10
```

**Get Average Temperature**
```bash
GET /api/sensor-data/average/sensor01?range=-1h
```

**Get Statistics**
```bash
GET /api/statistics?range=-24h
```

## 📊 Grafana Setup

1. Access Grafana at `http://localhost:3003`
2. Login: admin/admin
3. Add InfluxDB data source
4. Create dashboards for sensor monitoring

## 📖 Concepts

✅ Time-series data modeling  
✅ Flux query language  
✅ Aggregation windows  
✅ Retention policies  
✅ Tags và Fields  
✅ Downsampling  

## 🛠️ Tech Stack

- TypeScript + Express
- InfluxDB 2.7
- Grafana
- Docker Compose

---

*Tags: #influxdb #time-series #iot #grafana #typescript*
