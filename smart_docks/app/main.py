import os
import uuid
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Header
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel
from openai import OpenAI
from pypdf import PdfReader
import docx2txt

from rag import upsert_document, search
from prompts import ANSWER_SYSTEM, SUMMARIZE_SYSTEM
from extractors import hybrid_extract
from token_utils import (
    enforce_input_budget_or_raise,
    limit_output_tokens,
    add_to_daily_budget_or_raise,
    count_tokens,
    safe_truncate_to_budget,
    MAX_INPUT_TOKENS,
)

# ----------------- تنظیمات مدل -----------------

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
client = OpenAI()

# شی اصلی FastAPI باید اسمش app باشد (نه api!)
app = FastAPI(title="Smart Document Processor (RAG + OpenAI)")


# ----------------- Utils -----------------


def read_text_from_file(f: UploadFile) -> str:
    name = (f.filename or "").lower()
    content = f.file.read()
    if name.endswith(".txt"):
        return content.decode("utf-8", errors="ignore")
    elif name.endswith(".pdf"):
        tmp = "/tmp/_up.pdf"
        with open(tmp, "wb") as w:
            w.write(content)
        reader = PdfReader(tmp)
        text = []
        for page in reader.pages:
            text.append(page.extract_text() or "")
        return "\n".join(text)
    elif name.endswith(".docx"):
        tmp = "/tmp/_up.docx"
        with open(tmp, "wb") as w:
            w.write(content)
        return docx2txt.process(tmp) or ""
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Use .pdf .docx .txt",
        )


# ----------------- Schemas -----------------


class IngestResp(BaseModel):
    doc_id: str
    chunks: int


class QueryReq(BaseModel):
    question: str
    top_k: int = 5
    doc_id: Optional[str] = None


class QueryResp(BaseModel):
    answer: str
    citations: List[Dict[str, Any]]


class SummReq(BaseModel):
    doc_id: str
    top_k: int = 20


class ExtractReq(BaseModel):
    doc_id: str
    fields: List[str] = ["invoice_number", "date", "total_amount"]
    top_k: int = 10


# ----------------- Error handlers -----------------


@app.exception_handler(ValueError)
async def token_errors(request, exc: ValueError):
    msg = str(exc)
    if "token_limit_exceeded" in msg:
        return JSONResponse(
            status_code=413,
            content={"error": "token_limit_exceeded", "detail": msg},
        )
    if (
        "token_daily_budget_exceeded" in msg
        or "user_token_budget_exceeded" in msg
    ):
        return JSONResponse(
            status_code=429,
            content={"error": "token_budget_exceeded", "detail": msg},
        )
    return PlainTextResponse(str(exc), status_code=400)


# ----------------- Health check -----------------


@app.get("/health")
async def health():
    """
    برای تست سریع اینکه سرویس بالا است یا نه.
    """
    return {"status": "ok"}


# ----------------- Endpoints -----------------


@app.post("/ingest", response_model=IngestResp)
async def ingest(
    file: UploadFile = File(...),
    doc_id: Optional[str] = Form(None),
    title: Optional[str] = Form(None),
):
    text = read_text_from_file(file)
    _doc_id = doc_id or str(uuid.uuid4())
    meta = {"title": title or file.filename}
    chunks = upsert_document(_doc_id, text, meta)
    return IngestResp(doc_id=_doc_id, chunks=chunks)


@app.post("/query", response_model=QueryResp)
async def query(req: QueryReq, x_user_id: Optional[str] = Header(None)):
    hits = search(req.question, top_k=req.top_k, filter_doc_id=req.doc_id)
    context_parts = [f"[chunk_id={h['chunk_id']}]\n{h['text']}" for h in hits]

    # کنترل سقف ورودی (سؤال + کانتکست)
    raw_inputs = [req.question] + context_parts
    try:
        enforce_input_budget_or_raise(raw_inputs, user_id=x_user_id)
    except ValueError:
        # truncate کانتکست تا برسیم به سقف
        allowed_for_ctx = MAX_INPUT_TOKENS - count_tokens([req.question])
        context_parts = safe_truncate_to_budget(context_parts, allowed_for_ctx)

    context = (
        "\n\n---\n\n".join(context_parts)
        if context_parts
        else "NO CONTEXT"
    )
    messages = [
        {"role": "system", "content": ANSWER_SYSTEM},
        {
            "role": "user",
            "content": f"Question: {req.question}\n\nContext:\n{context}",
        },
    ]

    # تخمین و ثبت بودجهٔ ورودی
    in_tokens = count_tokens([m["content"] for m in messages])
    add_to_daily_budget_or_raise(in_tokens, user_id=x_user_id)

    # محدودیت خروجی
    max_out = limit_output_tokens()
    resp = client.chat.completions.create(
        model=OPENAI_MODEL,
        messages=messages,
        temperature=0,
        max_tokens=max_out,
    )

    # ثبت بودجهٔ خروجی (حداکثر)
    add_to_daily_budget_or_raise(max_out, user_id=x_user_id)

    answer = resp.choices[0].message.content
    return QueryResp(answer=answer, citations=hits)


@app.post("/summarize")
async def summarize(req: SummReq, x_user_id: Optional[str] = Header(None)):
    hits = search(
        "summary of the document",
        top_k=req.top_k,
        filter_doc_id=req.doc_id,
    )
    pieces = [h["text"] for h in hits] or ["NO TEXT"]

    # کنترل ورودی
    try:
        enforce_input_budget_or_raise(pieces, user_id=x_user_id)
    except ValueError:
        pieces = safe_truncate_to_budget(pieces, MAX_INPUT_TOKENS)

    messages = [
        {"role": "system", "content": SUMMARIZE_SYSTEM},
        {"role": "user", "content": "\n\n".join(pieces)},
    ]
    in_tokens = count_tokens([m["content"] for m in messages])
    add_to_daily_budget_or_raise(in_tokens, user_id=x_user_id)

    max_out = limit_output_tokens()
    resp = client.chat.completions.create(
        model=OPENAI_MODEL,
        messages=messages,
        temperature=0.2,
        max_tokens=max_out,
    )
    add_to_daily_budget_or_raise(max_out, user_id=x_user_id)

    return {
        "doc_id": req.doc_id,
        "summary": resp.choices[0].message.content,
        "used_chunks": hits,
    }


@app.post("/extract")
async def extract(req: ExtractReq, x_user_id: Optional[str] = Header(None)):
    hits = search(
        "invoice fields date total number amount",
        top_k=req.top_k,
        filter_doc_id=req.doc_id,
    )
    text = "\n\n".join([h["text"] for h in hits]) or ""

    # ورودی را کنترل کنیم
    try:
        enforce_input_budget_or_raise([text], user_id=x_user_id)
    except ValueError:
        # اگر متن زیاد بود، کمی truncate
        text = "\n".join(
            safe_truncate_to_budget([text], MAX_INPUT_TOKENS)
        )

    data = hybrid_extract(text, req.fields)

    # هزینهٔ تقریباً ناچیز LLM در hybrid_extract را هم در بودجه لحاظ کنیم (محافظه‌کارانه)
    # (این فراخوانی محتوای محدود دارد؛ برای سادگی 256 توکن در نظر می‌گیریم)
    add_to_daily_budget_or_raise(256, user_id=x_user_id)

    return {"doc_id": req.doc_id, "fields": data, "used_chunks": hits}
