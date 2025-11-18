import os
import uuid
from typing import List, Dict, Optional
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels
from openai import OpenAI

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
QDRANT_URL = os.getenv("QDRANT_URL", "http://vector-db:6333")
COLLECTION = os.getenv("QDRANT_COLLECTION", "docs")

client = OpenAI()
qdr = QdrantClient(url=QDRANT_URL)

def ensure_collection(vector_size: int = 1536):
    """ایجاد کالکشن Qdrant اگر وجود ندارد"""
    try:
        qdr.get_collection(COLLECTION)
    except Exception:
        qdr.create_collection(
            collection_name=COLLECTION,
            vectors_config=qmodels.VectorParams(
                size=vector_size, distance=qmodels.Distance.COSINE
            )
        )

def embed_texts(texts: List[str]) -> List[List[float]]:
    """دریافت embedding از OpenAI"""
    resp = client.embeddings.create(model=EMBEDDING_MODEL, input=texts)
    return [d.embedding for d in resp.data]

def chunk_text(text: str, chunk_size: int = 800, overlap: int = 100) -> List[str]:
    """تقسیم متن به چانک‌های ساده بر اساس کاراکتر (MVP)"""
    chunks = []
    start = 0
    n = len(text)
    while start < n:
        end = min(start + chunk_size, n)
        chunks.append(text[start:end])
        nxt = end - overlap
        start = nxt if nxt > start else end
    return [c.strip() for c in chunks if c.strip()]

def upsert_document(doc_id: str, text: str, meta: Dict):
    """چانک‌کردن، embedding و ذخیره در Qdrant"""
    ensure_collection()
    chunks = chunk_text(text)
    if not chunks:
        return 0
    vectors = embed_texts(chunks)

    points = []
    for idx, (vec, chunk) in enumerate(zip(vectors, chunks)):
        points.append(
            qmodels.PointStruct(
                id=str(uuid.uuid4()),
                vector=vec,
                payload={
                    "doc_id": doc_id,
                    "chunk_id": idx,
                    "text": chunk,
                    **meta
                }
            )
        )
    qdr.upsert(collection_name=COLLECTION, points=points)
    return len(points)

def search(query: str, top_k: int = 5, filter_doc_id: Optional[str] = None) -> List[Dict]:
    """جست‌وجوی برداری در Qdrant و برگرداندن چانک‌های نزدیک"""
    ensure_collection()
    qvec = embed_texts([query])[0]
    qfilter = None
    if filter_doc_id:
        qfilter = qmodels.Filter(
            must=[qmodels.FieldCondition(
                key="doc_id",
                match=qmodels.MatchValue(value=filter_doc_id)
            )]
        )
    res = qdr.search(
        collection_name=COLLECTION,
        query_vector=qvec,
        query_filter=qfilter,
        limit=top_k,
        with_payload=True
    )
    out = []
    for r in res:
        payload = r.payload or {}
        out.append({
            "score": r.score,
            "doc_id": payload.get("doc_id"),
            "chunk_id": payload.get("chunk_id"),
            "text": payload.get("text", "")
        })
    return out
