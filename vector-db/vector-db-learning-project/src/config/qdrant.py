from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
import os
from dotenv import load_dotenv

load_dotenv()

QDRANT_HOST = os.getenv("QDRANT_HOST", "localhost")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))
COLLECTION_NAME = os.getenv("QDRANT_COLLECTION", "documents")

client = QdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)

def init_collection(vector_size: int = 384):
    """Initialize Qdrant collection if it doesn't exist"""
    collections = client.get_collections().collections
    collection_names = [c.name for c in collections]
    
    if COLLECTION_NAME not in collection_names:
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
        )
        print(f"✅ Collection '{COLLECTION_NAME}' created")
    else:
        print(f"✅ Collection '{COLLECTION_NAME}' already exists")

def check_connection() -> bool:
    """Check Qdrant connection"""
    try:
        client.get_collections()
        print("✅ Qdrant connection successful")
        return True
    except Exception as e:
        print(f"❌ Qdrant connection failed: {e}")
        return False
