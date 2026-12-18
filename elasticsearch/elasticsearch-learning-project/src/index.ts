import cors from 'cors';
import * as dotenv from 'dotenv';
import express from 'express';
import { checkConnection, initializeIndex } from './config/elasticsearch';
import routes from './routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/', (_req, res) => {
  res.json({
    name: 'Elasticsearch Learning Project',
    version: '1.0.0',
    endpoints: {
      articles: {
        'POST /api/articles': 'Index a new article',
        'POST /api/articles/bulk': 'Bulk index articles',
        'GET /api/articles/:id': 'Get article by ID',
        'PUT /api/articles/:id': 'Update article',
        'DELETE /api/articles/:id': 'Delete article',
      },
      search: {
        'GET /api/search': 'Search articles (params: q, tags, category, author, from, size)',
        'GET /api/suggest': 'Autocomplete suggestions (params: q)',
      },
      analytics: {
        'GET /api/analytics': 'Get search analytics',
      },
    },
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

// Initialize and start server
const startServer = async () => {
  try {
    // Check Elasticsearch connection
    const isConnected = await checkConnection();
    if (!isConnected) {
      console.error('Failed to connect to Elasticsearch. Please check your configuration.');
      process.exit(1);
    }

    // Initialize index
    await initializeIndex();

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📝 API documentation available at http://localhost:${PORT}`);
      console.log(`🔍 Elasticsearch: ${process.env.ELASTICSEARCH_NODE || 'http://localhost:9200'}`);
      console.log(`📊 Kibana: http://localhost:5601`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
