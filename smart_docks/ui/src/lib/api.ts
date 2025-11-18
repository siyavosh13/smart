const DEFAULT_API =
  (import.meta.env.VITE_API_BASE as string) || "http://localhost:8000";

export const API_BASE = DEFAULT_API.replace(/\/+$/, "");

async function jsonPOST(path: string, payload: any) {
  const r = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function ingestFile(file: File, doc_id?: string) {
  const fd = new FormData();
  fd.append("file", file);
  if (doc_id) fd.append("doc_id", doc_id);
  const r = await fetch(`${API_BASE}/ingest`, { method: "POST", body: fd });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export const queryDocs = (query: string, top_k = 4, doc_id?: string) =>
  jsonPOST("/query", { query, top_k, ...(doc_id ? { doc_id } : {}) });

export const summarizeDoc = (doc_id: string, mode = "auto") =>
  jsonPOST("/summarize", { doc_id, mode });

export const extractFields = (doc_id: string, schema: any) =>
  jsonPOST("/extract", { doc_id, schema });
