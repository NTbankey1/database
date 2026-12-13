import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/config';
import { redis } from './config/redis';
import cacheRoutes from './routes/cacheRoutes';

const app: Express = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', async (req, res) => {
  try {
    await redis.ping();
    res.json({
      status: 'healthy',
      redis: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      redis: 'disconnected',
    });
  }
});

// Routes
app.use('/api/cache', cacheRoutes);

// Root
app.get('/', (req, res) => {
  res.json({
    message: 'Redis Learning Project API',
    version: '1.0.0',
    features: [
      'String operations',
      'JSON caching',
      'Counters',
      'Hashes',
      'Lists',
      'Sets',
      'Sorted Sets (Leaderboards)',
      'Pub/Sub',
    ],
    endpoints: {
      cache: '/api/cache',
      health: '/health',
    },
  });
});

// Start server
app.listen(config.port, () => {
  console.log(`🚀 Server is running on http://localhost:${config.port}`);
  console.log(`📚 API Documentation:`);
  console.log(`   - Cache: http://localhost:${config.port}/api/cache`);
  console.log(`   - Health: http://localhost:${config.port}/health`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing server');
  const { disconnectRedis } = await import('./config/redis');
  await disconnectRedis();
  process.exit(0);
});

