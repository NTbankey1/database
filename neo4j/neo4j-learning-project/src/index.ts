import cors from 'cors';
import * as dotenv from 'dotenv';
import express from 'express';
import { checkConnection, closeDriver, createConstraints, initNeo4j } from './config/neo4j';
import routes from './routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.json({
    name: 'Neo4j Learning Project',
    version: '1.0.0',
    endpoints: {
      users: {
        'POST /api/users': 'Create user',
        'GET /api/users/:id': 'Get user by ID',
        'DELETE /api/users/:id': 'Delete user',
        'GET /api/users/:userId/network': 'Get user network (followers, following)',
      },
      posts: {
        'POST /api/posts': 'Create post',
        'GET /api/posts': 'Get posts',
      },
      relationships: {
        'POST /api/follow': 'Follow user',
        'POST /api/like': 'Like post',
      },
      recommendations: {
        'GET /api/recommendations/friends/:userId': 'Get friend recommendations',
        'GET /api/recommendations/content/:userId': 'Get content recommendations',
      },
      graph: {
        'GET /api/path?userId1=X&userId2=Y': 'Find shortest path between users',
      },
    },
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

// Initialize and start server
const startServer = async () => {
  try {
    // Initialize Neo4j driver
    initNeo4j();

    // Check connection
    const isConnected = await checkConnection();
    if (!isConnected) {
      console.error('Failed to connect to Neo4j. Please check your configuration.');
      process.exit(1);
    }

    // Create constraints
    await createConstraints();

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📝 API documentation available at http://localhost:${PORT}`);
      console.log(`🔗 Neo4j Browser: http://localhost:7474`);
      console.log(`⚡ Bolt: ${process.env.NEO4J_URI || 'bolt://localhost:7687'}`);
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\\nShutting down gracefully...');
      await closeDriver();
      process.exit(0);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    await closeDriver();
    process.exit(1);
  }
};

startServer();
