# 🔮 Vector Database Learning Project

Dự án học tập Vector Database với Qdrant, sentence-transformers và FastAPI.

## 🎯 Mục Đích

Học các concepts của Vector Database:
- Embeddings generation với sentence-transformers
- Semantic search (tìm kiếm theo nghĩa)
- Vector similarity (cosine similarity)
- Hybrid search (vector + metadata filtering)
- RAG (Retrieval-Augmented Generation) basics

## 🚀 Cài Đặt

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or
venv\\Scripts\\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Start Qdrant
docker-compose up -d

# Run application
python -m src.main
```

Server: `http://localhost:8000`  
Qdrant UI: `http://localhost:6333/dashboard`  
API Docs: `http://localhost:8000/docs`

## 🔗 API Endpoints

**Add Document**
```bash
POST /documents
{
  "text": "Machine learning is a subset of artificial intelligence",
  "metadata": {"category": "AI", "author": "John"}
}
```

**Bulk Add**
```bash
POST /documents/bulk
{
  "documents": [
    {"text": "Python is a programming language", "metadata": {"category": "Programming"}},
    {"text": "Neural networks are used in deep learning", "metadata": {"category": "AI"}}
  ]
}
```

**Semantic Search**
```bash
POST /search
{
  "query": "What is AI?",
  "limit": 5,
  "score_threshold": 0.5
}
```

**Search with Filter**
```bash
POST /search/filter
{
  "query": "programming",
  "filter_field": "category",
  "filter_value": "Programming",
  "limit": 5
}
```

**Get Document**
```bash
GET /documents/{doc_id}
```

**Delete Document**
```bash
DELETE /documents/{doc_id}
```

**Collection Info**
```bash
GET /collection/info
```

## 🧪 Example Workflow

```bash
# 1. Add documents about different topics
curl -X POST http://localhost:8000/documents/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "documents": [
      {"text": "Python is a high-level programming language", "metadata": {"category": "Programming"}},
      {"text": "Machine learning algorithms learn from data", "metadata": {"category": "AI"}},
      {"text": "Docker containers package applications", "metadata": {"category": "DevOps"}},
      {"text": "Neural networks mimic the human brain", "metadata": {"category": "AI"}},
      {"text": "JavaScript runs in web browsers", "metadata": {"category": "Programming"}}
    ]
  }'

# 2. Semantic search - find similar concepts
curl -X POST http://localhost:8000/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is artificial intelligence?",
    "limit": 3
  }'

# 3. Search with metadata filtering
curl -X POST http://localhost:8000/search/filter \
  -H "Content-Type: application/json" \
  -d '{
    "query": "coding languages",
    "filter_field": "category",
    "filter_value": "Programming",
    "limit": 5
  }'

# 4. Get collection statistics
curl http://localhost:8000/collection/info
```

## 📊 How It Works

1. **Embeddings**: Text is converted to 384-dimensional vectors using sentence-transformers
2. **Storage**: Vectors stored in Qdrant with metadata
3. **Search**: Query converted to vector, cosine similarity finds nearest neighbors
4. **Results**: Most similar documents ranked by score (0-1)

## 📖 Concepts

✅ **Vector Embeddings** - Text → Numbers  
✅ **Semantic Search** - Search by meaning, not keywords  
✅ **Cosine Similarity** - Measure vector similarity  
✅ **Dense Retrieval** - Vector-based retrieval  
✅ **Hybrid Search** - Vector + metadata filtering  
✅ **RAG Foundations** - Document retrieval for LLMs  

## 🛠️ Tech Stack

- **Language**: Python 3.10+
- **Framework**: FastAPI
- **Vector DB**: Qdrant
- **Embeddings**: sentence-transformers (all-MiniLM-L6-v2)
- **Container**: Docker

## 📚 Resources

- [Qdrant Documentation](https://qdrant.tech/documentation/)
- [Sentence Transformers](https://www.sbert.net/)
- [FastAPI](https://fastapi.tiangolo.com/)

## 🧹 Cleanup

```bash
docker-compose down -v
```

---

*Tags: #vector-database #qdrant #semantic-search #embeddings #rag #python #fastapi*
