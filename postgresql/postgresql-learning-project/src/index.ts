import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env';
import { checkDatabaseConnection } from './config/database';
import { errorHandler } from './utils/errorHandler';
import userRoutes from './routes/userRoutes';
import postRoutes from './routes/postRoutes';

const app: Express = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req, res) => {
  const dbConnected = await checkDatabaseConnection();
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'healthy' : 'unhealthy',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'PostgreSQL Learning Project API',
    version: '1.0.0',
    features: [
      'JSON/JSONB support',
      'Array fields',
      'Full-text search',
      'Advanced indexes (GIN, GiST)',
      'CTE and Window functions',
    ],
    endpoints: {
      users: '/api/users',
      posts: '/api/posts',
      health: '/health',
    },
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    const dbConnected = await checkDatabaseConnection();
    if (!dbConnected) {
      console.error('❌ Database connection failed. Please check your DATABASE_URL.');
      process.exit(1);
    }

    console.log('✅ PostgreSQL connected successfully');

    app.listen(config.port, () => {
      console.log(`🚀 Server is running on http://localhost:${config.port}`);
      console.log(`📚 API Documentation:`);
      console.log(`   - Users: http://localhost:${config.port}/api/users`);
      console.log(`   - Posts: http://localhost:${config.port}/api/posts`);
      console.log(`   - Health: http://localhost:${config.port}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  const { disconnectDatabase } = await import('./config/database');
  await disconnectDatabase();
  process.exit(0);
});

