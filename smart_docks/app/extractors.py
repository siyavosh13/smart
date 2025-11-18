import re
from typing import Dict, Any, List
from openai import OpenAI
import os
import json

MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
client = OpenAI()

# چند regex معمولی (نمونه)
REGEXES = {
    "invoice_number": r"(?:Invoice\s*No\.?|Invoice\s*#|شماره\s*فاکتور)\s*[:\-\s]*([A-Z0-9\-\/]+)",
    "date": r"(?:Date|تاریخ)\s*[:\-\s]*([0-9]{4}[-\/.][0-9]{1,2}[-\/.][0-9]{1,2})",
    "total_amount": r"(?:Total|مجموع|جمع\s*کل)\s*[:\-\s]*([0-9\.,]+)"
}

def regex_extract(text: str) -> Dict[str, Any]:
    out = {}
    for k, pattern in REGEXES.items():
        m = re.search(pattern, text, flags=re.IGNORECASE)
        if m:
            out[k] = m.group(1)
    return out

def llm_extract(text: str, fields: List[str]) -> Dict[str, Any]:
    system = "You are an expert data extractor. Return strict JSON with only the requested keys."
    user = f"Extract the fields {fields} from the following document text. Return JSON only.\n\n{text[:6000]}"
    resp = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "system", "content": system},
                  {"role": "user", "content": user}],
        temperature=0
    )
    content = resp.choices[0].message.content
    try:
        return json.loads(content)
    except Exception:
        m = re.search(r"\{[\s\S]*\}", content)
        return json.loads(m.group(0)) if m else {"raw": content}

def hybrid_extract(text: str, fields: List[str]) -> Dict[str, Any]:
    out = regex_extract(text)
    missing = [f for f in fields if f not in out]
    if missing:
        llm = llm_extract(text, missing)
        out.update(llm)
    return out
