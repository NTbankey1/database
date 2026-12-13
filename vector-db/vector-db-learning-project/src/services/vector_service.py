from sentence_transformers import SentenceTransformer
from qdrant_client.models import PointStruct, Filter, FieldCondition, MatchValue
from typing import List, Dict
import uuid
import os
from src.config.qdrant import client, COLLECTION_NAME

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
        
        payload = {"text": text}
        if metadata:
            payload.update(metadata)
        
        point = PointStruct(
            id=doc_id,
            vector=embedding,
            payload=payload
        )
        
        client.upsert(
            collection_name=COLLECTION_NAME,
            points=[point]
        )
        
        return doc_id
    
    async def add_documents_bulk(self, documents: List[Dict]) -> List[str]:
        """Add multiple documents"""
        points = []
        doc_ids = []
        
        for doc in documents:
            doc_id = str(uuid.uuid4())
            doc_ids.append(doc_id)
            embedding = self.generate_embedding(doc["text"])
            
            payload = {"text": doc["text"]}
            if "metadata" in doc:
                payload.update(doc["metadata"])
            
            points.append(PointStruct(
                id=doc_id,
                vector=embedding,
                payload=payload
            ))
        
        client.upsert(
            collection_name=COLLECTION_NAME,
            points=points
        )
        
        return doc_ids
    
    async def semantic_search(self, query: str, limit: int = 5, score_threshold: float = 0.0) -> List[Dict]:
        """Perform semantic search"""
        query_vector = self.generate_embedding(query)
        
        results = client.search(
            collection_name=COLLECTION_NAME,
            query_vector=query_vector,
            limit=limit,
            score_threshold=score_threshold
        )
        
        return [
            {
                "id": hit.id,
                "score": hit.score,
                "text": hit.payload.get("text"),
                "metadata": {k: v for k, v in hit.payload.items() if k != "text"}
            }
            for hit in results
        ]
    
    async def search_with_filter(self, query: str, filter_field: str, filter_value: str, limit: int = 5) -> List[Dict]:
        """Semantic search with metadata filtering"""
        query_vector = self.generate_embedding(query)
        
        search_filter = Filter(
            must=[
                FieldCondition(
                    key=filter_field,
                    match=MatchValue(value=filter_value)
                )
            ]
        )
        
        results = client.search(
            collection_name=COLLECTION_NAME,
            query_vector=query_vector,
            query_filter=search_filter,
            limit=limit
        )
        
        return [
            {
                "id": hit.id,
                "score": hit.score,
                "text": hit.payload.get("text"),
                "metadata": {k: v for k, v in hit.payload.items() if k != "text"}
            }
            for hit in results
        ]
    
    async def get_document(self, doc_id: str) -> Dict:
        """Get document by ID"""
        result = client.retrieve(
            collection_name=COLLECTION_NAME,
            ids=[doc_id]
        )
        
        if not result:
            return None
        
        point = result[0]
        return {
            "id": point.id,
            "text": point.payload.get("text"),
            "metadata": {k: v for k, v in point.payload.items() if k != "text"}
        }
    
    async def delete_document(self, doc_id: str) -> bool:
        """Delete document by ID"""
        client.delete(
            collection_name=COLLECTION_NAME,
            points_selector=[doc_id]
        )
        return True
    
    async def get_collection_info(self) -> Dict:
        """Get collection statistics"""
        info = client.get_collection(collection_name=COLLECTION_NAME)
        return {
            "name": COLLECTION_NAME,
            "vectors_count": info.vectors_count,
            "points_count": info.points_count,
            "status": info.status
        }
