# 🔍 Elasticsearch Learning Project

Dự án học tập Elasticsearch với TypeScript, Express và Docker.

## 🎯 Mục Đích

Học các tính năng của Elasticsearch:
- Full-text search với relevance scoring
- Autocomplete/Suggestions
- Faceted search (filtering by categories, tags, authors)
- Search analytics và aggregations
- Fuzzy matching
- Highlighting search results
- Custom analyzers

## 🚀 Cài Đặt

### Prerequisites
- Node.js 18+
- Docker và Docker Compose

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Start Elasticsearch và Kibana
docker-compose up -d

# 4. Wait for Elasticsearch to be ready (khoảng 30s)
# Check: http://localhost:9200

# 5. Start development server
npm run dev
```

Server sẽ chạy tại `http://localhost:3000`

## 📚 Elasticsearch Features

### 1. Full-Text Search
- Multi-field search (title, content)
- Relevance scoring với field boosting
- Fuzzy matching cho typos
- Highlighting kết quả tìm kiếm

### 2. Autocomplete
- Edge N-gram tokenizer
- Custom analyzer cho autocomplete
- Real-time suggestions

### 3. Faceted Search
- Filter theo categories
- Filter theo tags
- Filter theo authors
- Aggregations cho facets

### 4. Analytics
- Total articles, views, likes
- Top categories và tags
- Articles by month
- Usage statistics

### 5. Advanced Indexing
- Custom mappings
- Multi-field types
- Keyword fields cho exact matching
- Date fields cho time-based queries

## 🔗 API Endpoints

### Articles

**Create Article**
```bash
POST /api/articles
Content-Type: application/json

{
  "id": "1",
  "title": "Introduction to Elasticsearch",
  "content": "Elasticsearch is a distributed search engine...",
  "author": "John Doe",
  "tags": ["elasticsearch", "search", "database"],
  "category": "Technology",
  "publishedAt": "2025-01-15T00:00:00Z",
  "views": 100,
  "likes": 10
}
```

**Bulk Index Articles**
```bash
POST /api/articles/bulk
Content-Type: application/json

{
  "articles": [
    { "id": "1", "title": "...", "content": "...", ... },
    { "id": "2", "title": "...", "content": "...", ... }
  ]
}
```

**Get Article by ID**
```bash
GET /api/articles/:id
```

**Update Article**
```bash
PUT /api/articles/:id
Content-Type: application/json

{
  "views": 150,
  "likes": 15
}
```

**Delete Article**
```bash
DELETE /api/articles/:id
```

### Search

**Search Articles**
```bash
# Basic search
GET /api/search?q=elasticsearch

# Search with filters
GET /api/search?q=database&category=Technology&tags=search,nosql

# Pagination
GET /api/search?q=elasticsearch&from=0&size=10

# Search by author
GET /api/search?author=John%20Doe
```

**Autocomplete Suggestions**
```bash
GET /api/suggest?q=elasti
```

### Analytics

**Get Analytics**
```bash
GET /api/analytics
```

## 📊 Kibana

Kibana UI available at `http://localhost:5601`

Features:
- Dev Tools for running queries
- Index management
- Visualizations
- Monitoring

## 🧪 Example Workflow

```bash
# 1. Index sample articles
curl -X POST http://localhost:3000/api/articles/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "articles": [
      {
        "id": "1",
        "title": "Getting Started with Elasticsearch",
        "content": "Elasticsearch is a powerful search engine...",
        "author": "Alice Smith",
        "tags": ["elasticsearch", "tutorial", "search"],
        "category": "Technology",
        "publishedAt": "2025-01-15T10:00:00Z",
        "views": 250,
        "likes": 42
      },
      {
        "id": "2",
        "title": "Advanced Elasticsearch Queries",
        "content": "Learn about complex queries in Elasticsearch...",
        "author": "Bob Johnson",
        "tags": ["elasticsearch", "advanced", "queries"],
        "category": "Technology",
        "publishedAt": "2025-01-20T14:30:00Z",
        "views": 180,
        "likes": 28
      }
    ]
  }'

# 2. Search for articles
curl "http://localhost:3000/api/search?q=elasticsearch"

# 3. Get autocomplete suggestions
curl "http://localhost:3000/api/suggest?q=advan"

# 4. Search with filters
curl "http://localhost:3000/api/search?q=elasticsearch&category=Technology&tags=tutorial"

# 5. Get analytics
curl "http://localhost:3000/api/analytics"
```

## 📖 Concepts Học Được

✅ **Full-Text Search** - Search engine fundamentals  
✅ **Inverted Index** - How Elasticsearch stores data  
✅ **Analyzers** - Text processing and tokenization  
✅ **Mappings** - Schema definition  
✅ **Aggregations** - Data analytics  
✅ **Faceted Search** - Filtering and navigation  
✅ **Relevance Scoring** - BM25 algorithm  
✅ **Highlighting** - Show search matches  
✅ **Fuzzy Matching** - Handle typos  
✅ **Edge N-grams** - Autocomplete implementation  

## 🛠️ Tech Stack

- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: Elasticsearch 8.11
- **Container**: Docker Compose
- **Tools**: Kibana (visualization)

## 📚 Tài Liệu

- [Elasticsearch Documentation](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [Elasticsearch Client for Node.js](https://www.elastic.co/guide/en/elasticsearch/client/javascript-api/current/index.html)
- [Kibana Guide](https://www.elastic.co/guide/en/kibana/current/index.html)

## 🧹 Cleanup

```bash
# Stop and remove containers
docker-compose down

# Remove volumes (delete data)
docker-compose down -v
```

---

*Tags: #elasticsearch #search #full-text-search #typescript #express*
