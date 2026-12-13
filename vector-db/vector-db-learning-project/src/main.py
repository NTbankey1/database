from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
import uvicorn
import os
from dotenv import load_dotenv

from src.config.qdrant import check_connection, init_collection
from src.services.vector_service import VectorService

load_dotenv()

app = FastAPI(
    title="Vector Database Learning Project",
    description="Semantic search with Qdrant and sentence-transformers",
    version="1.0.0"
)

vector_service = VectorService()

class Document(BaseModel):
    text: str
    metadata: Optional[Dict] = None

class BulkDocuments(BaseModel):
    documents: List[Document]

class SearchQuery(BaseModel):
    query: str
    limit: int = 5
    score_threshold: float = 0.0

class FilteredSearchQuery(BaseModel):
    query: str
    filter_field: str
    filter_value: str
    limit: int = 5

@app.on_event("startup")
async def startup_event():
    """Initialize on startup"""
    if not check_connection():
        raise Exception("Failed to connect to Qdrant")
    init_collection(vector_size=vector_service.vector_size)

@app.get("/")
async def root():
    return {
        "name": "Vector Database Learning Project",
        "endpoints": {
            "POST /documents": "Add a document",
            "POST /documents/bulk": "Add multiple documents",
            "POST /search": "Semantic search",
            "POST /search/filter": "Search with metadata filtering",
            "GET /documents/{doc_id}": "Get document by ID",
            "DELETE /documents/{doc_id}": "Delete document",
            "GET /collection/info": "Get collection statistics"
        }
    }

@app.get("/health")
async def health():
    return {"status": "OK"}

@app.post("/documents")
async def add_document(document: Document):
    """Add a document to the vector database"""
    doc_id = await vector_service.add_document(
        text=document.text,
        metadata=document.metadata
    )
    return {"id": doc_id, "message": "Document added successfully"}

@app.post("/documents/bulk")
async def add_documents_bulk(bulk: BulkDocuments):
    """Add multiple documents"""
    docs = [{"text": doc.text, "metadata": doc.metadata} for doc in bulk.documents]
    doc_ids = await vector_service.add_documents_bulk(docs)
    return {"ids": doc_ids, "count": len(doc_ids), "message": "Documents added successfully"}

@app.post("/search")
async def search(query: SearchQuery):
    """Perform semantic search"""
    results = await vector_service.semantic_search(
        query=query.query,
        limit=query.limit,
        score_threshold=query.score_threshold
    )
    return {"query": query.query, "results": results}

@app.post("/search/filter")
async def search_with_filter(query: FilteredSearchQuery):
    """Semantic search with metadata filtering"""
    results = await vector_service.search_with_filter(
        query=query.query,
        filter_field=query.filter_field,
        filter_value=query.filter_value,
        limit=query.limit
    )
    return {"query": query.query, "filter": {query.filter_field: query.filter_value}, "results": results}

@app.get("/documents/{doc_id}")
async def get_document(doc_id: str):
    """Get document by ID"""
    result = await vector_service.get_document(doc_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result

@app.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    """Delete document by ID"""
    await vector_service.delete_document(doc_id)
    return {"id": doc_id, "message": "Document deleted successfully"}

@app.get("/collection/info")
async def get_collection_info():
    """Get collection statistics"""
    info = await vector_service.get_collection_info()
    return info

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("src.main:app", host="0.0.0.0", port=port, reload=True)
