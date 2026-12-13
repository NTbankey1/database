# 04. Code Walkthrough - Vector DB Project

## 📋 Overview

Phân tích code của Vector DB project với Python và Qdrant.

## 📁 Key Files

### vector_service.py

```python
class VectorService:
    def __init__(self):
        model_name = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
        self.model = SentenceTransformer(model_name)
        self.vector_size = self.model.get_sentence_embedding_dimension()
    
    def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding vector from text"""
        return self.model.encode(text).tolist()
    
    async def add_document(self, text: str, metadata: Dict = None) -> str:
        """Add a document to the vector database"""
        doc_id = str(uuid.uuid4())
        embedding = self.generate_embedding(text)
        
        point = PointStruct(
            id=doc_id,
            vector=embedding,
            payload={"text": text, **(metadata or {})}
        )
        
        client.upsert(
            collection_name=COLLECTION_NAME,
            points=[point]
        )
        
        return doc_id
    
    async def semantic_search(self, query: str, limit: int = 5) -> List[Dict]:
        """Perform semantic search"""
        query_vector = self.generate_embedding(query)
        
        results = client.search(
            collection_name=COLLECTION_NAME,
            query_vector=query_vector,
            limit=limit
        )
        
        return [
            {
                "id": hit.id,
                "score": hit.score,
                "text": hit.payload.get("text"),
                "metadata": hit.payload
            }
            for hit in results
        ]
```

**Vector DB Features**:
- Embedding generation
- Semantic search
- Cosine similarity
- Metadata filtering

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - Vector DB concepts










