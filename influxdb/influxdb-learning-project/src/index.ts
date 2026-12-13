import cors from 'cors';
import * as dotenv from 'dotenv';
import express from 'express';
import { checkConnection } from './config/influxdb';
import routes from './routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    name: 'InfluxDB Time-Series Learning Project',
    version: '1.0.0',
    endpoints: {
      'POST /api/sensor-data': 'Write sensor data',
      'POST /api/sensor-data/bulk': 'Write bulk sensor data',
      'GET /api/sensor-data/latest?limit=10': 'Get latest readings',
      'GET /api/sensor-data/average/:deviceId?range=-1h': 'Get average temperature',
      'GET /api/statistics?range=-24h': 'Get aggregated statistics',
    },
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

const startServer = async () => {
  try {
    const isConnected = await checkConnection();
    if (!isConnected) {
      console.error('Failed to connect to InfluxDB.');
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 InfluxDB UI: http://localhost:8086`);
      console.log(`📈 Grafana: http://localhost:3003`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
