import os
import time
import threading
from typing import List, Dict
import tiktoken

ENCODING_NAME = "cl100k_base"  # مناسب برای خانواده GPT-4o (تقریبی)

MAX_INPUT_TOKENS = int(os.getenv("MAX_INPUT_TOKENS", "3000"))
MAX_OUTPUT_TOKENS = int(os.getenv("MAX_OUTPUT_TOKENS", "512"))
DAILY_TOKEN_BUDGET = int(os.getenv("DAILY_TOKEN_BUDGET", "200000"))
ENABLE_PER_USER = os.getenv("ENABLE_PER_USER_BUDGET", "false").lower() == "true"

_lock = threading.Lock()
_daily_counter = {"ts": 0, "tokens": 0}
_user_counters: Dict[str, Dict[str, int]] = {}

def _epoch_day() -> int:
    return int(time.time() // 86400)

def _enc():
    return tiktoken.get_encoding(ENCODING_NAME)

def count_tokens(texts: List[str]) -> int:
    enc = _enc()
    total = 0
    for t in texts:
        if not t:
            continue
        total += len(enc.encode(t))
    return total

def enforce_input_budget_or_raise(chunks: List[str], user_id: str | None = None):
    used = count_tokens(chunks)
    if used > MAX_INPUT_TOKENS:
        raise ValueError(f"token_limit_exceeded: input tokens={used} > MAX_INPUT_TOKENS={MAX_INPUT_TOKENS}")

def limit_output_tokens() -> int:
    return MAX_OUTPUT_TOKENS

def add_to_daily_budget_or_raise(n_tokens: int, user_id: str | None = None):
    day = _epoch_day()
    with _lock:
        # سراسری
        if _daily_counter["ts"] != day:
            _daily_counter["ts"] = day
            _daily_counter["tokens"] = 0
        if _daily_counter["tokens"] + n_tokens > DAILY_TOKEN_BUDGET:
            raise ValueError(f"token_daily_budget_exceeded: { _daily_counter['tokens'] + n_tokens } > {DAILY_TOKEN_BUDGET}")
        _daily_counter["tokens"] += n_tokens

        # اختیاری: بودجه کاربر-محور
        if ENABLE_PER_USER:
            uid = user_id or "anonymous"
            u = _user_counters.get(uid, {"ts": day, "tokens": 0})
            if u["ts"] != day:
                u = {"ts": day, "tokens": 0}
            per_user_cap = int(DAILY_TOKEN_BUDGET * 0.2)  # مثال: 20% کل
            if u["tokens"] + n_tokens > per_user_cap:
                raise ValueError(f"user_token_budget_exceeded: {u['tokens'] + n_tokens} > {per_user_cap}")
            u["tokens"] += n_tokens
            _user_counters[uid] = u

def safe_truncate_to_budget(texts: List[str], max_tokens: int) -> List[str]:
    enc = _enc()
    out: List[str] = []
    total = 0
    for t in texts:
        toks = enc.encode(t or "")
        if total + len(toks) <= max_tokens:
            out.append(t)
            total += len(toks)
        else:
            allowed = max_tokens - total
            if allowed > 0:
                out.append(enc.decode(toks[:allowed]))
            break
    return out
