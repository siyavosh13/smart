import React, { useEffect, useState } from "react";

// آدرس بک‌اند
const API_BASE =
  (import.meta as any).env?.VITE_API_BASE || "http://localhost:8000";

// انواع پاسخ‌ها فقط برای مرتب بودن TypeScript
type IngestResp = {
  doc_id: string;
  chunks: number;
};

type CitationHit = {
  chunk_id: string;
  text: string;
  [key: string]: any;
};

type QueryResp = {
  answer: string;
  citations: CitationHit[];
};

type SummaryResp = {
  doc_id: string;
  summary: string;
  used_chunks: CitationHit[];
};

type ExtractResp = {
  doc_id: string;
  fields: Record<string, any>;
  used_chunks: CitationHit[];
};

const App: React.FC = () => {
  const [backendHealthy, setBackendHealthy] = useState<null | boolean>(null);

  // health-check بک‌اند
  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => {
        if (!r.ok) throw new Error("health failed");
        return r.json();
      })
      .then(() => setBackendHealthy(true))
      .catch(() => setBackendHealthy(false));
  }, []);

  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        background: "#0f172a",
        minHeight: "100vh",
        color: "#e5e7eb",
      }}
    >
      <header
        style={{
          borderBottom: "1px solid #1f2937",
          padding: "1rem 1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                background: "linear-gradient(135deg,#06b6d4,#4f46e5)",
                display: "grid",
                placeItems: "center",
                fontWeight: 700,
              }}
            >
              AD
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: "1.1rem" }}>
                AnishoDataVision
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af" }}>
                داشبورد مدیریت و تحلیل اسناد
              </div>
            </div>
          </div>
          <div style={{ fontSize: 12 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "0.25rem 0.6rem",
                borderRadius: 999,
                border: "1px solid #1f2937",
                backgroundColor: "#020617",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "999px",
                  backgroundColor:
                    backendHealthy === null
                      ? "#fbbf24"
                      : backendHealthy
                      ? "#22c55e"
                      : "#ef4444",
                }}
              />
              <span>Backend</span>
              <span style={{ opacity: 0.7, direction: "ltr" }}>
                {backendHealthy === null
                  ? "checking…"
                  : backendHealthy
                  ? "OK"
                  : "ERROR"}
              </span>
            </span>
          </div>
        </div>
      </header>

      <main style={{ padding: "1.5rem" }}>
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "grid",
            gap: "1rem",
          }}
        >
          <IngestSection />
          <QuerySection />
          <SummarizeSection />
          <ExtractSection />
        </div>
      </main>
    </div>
  );
};

// ------------- بخش ایندکس سند (ingest) -------------

const IngestSection: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [docId, setDocId] = useState("");
  const [title, setTitle] = useState("");
  const [result, setResult] = useState<IngestResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("لطفاً یک فایل انتخاب کن.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const fd = new FormData();
      fd.append("file", file, file.name);
      if (docId.trim()) fd.append("doc_id", docId.trim());
      if (title.trim()) fd.append("title", title.trim());

      const res = await fetch(`${API_BASE}/ingest`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "خطا در ingest");
      }
      const data: IngestResp = await res.json();
      setResult(data);
      setDocId(data.doc_id);
    } catch (err: any) {
      setError(err.message || "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>۱. ثبت و ایندکس سند (Ingest)</h2>
      <p style={cardDescStyle}>
        یک فایل PDF / DOCX / TXT را آپلود کن تا تکه‌تکه شده و داخل پایگاه برداری
        ذخیره شود.
      </p>

      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.75rem" }}>
        <div style={fieldGroupStyle}>
          <label style={labelStyle}>فایل سند</label>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <div style={fieldRowStyle}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Doc ID (اختیاری)</label>
            <input
              style={inputStyle}
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              placeholder="اگر خالی بگذاری، به‌صورت خودکار ساخته می‌شود"
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>عنوان (اختیاری)</label>
            <input
              style={inputStyle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: قرارداد فروش آبان"
            />
          </div>
        </div>

        <button type="submit" style={primaryButtonStyle} disabled={loading}>
          {loading ? "در حال آپلود..." : "ایندکس سند"}
        </button>
      </form>

      {error && <div style={errorStyle}>{error}</div>}

      {result && (
        <div style={resultBoxStyle}>
          <div>✅ سند با موفقیت ثبت شد.</div>
          <div>
            <strong>Doc ID:</strong> <code>{result.doc_id}</code>
          </div>
          <div>
            <strong>تعداد چانک‌ها:</strong> {result.chunks}
          </div>
        </div>
      )}
    </section>
  );
};

// ------------- بخش Query -------------

const QuerySection: React.FC = () => {
  const [question, setQuestion] = useState("");
  const [docId, setDocId] = useState("");
  const [topK, setTopK] = useState(5);
  const [result, setResult] = useState<QueryResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      setError("سؤال را وارد کن.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const body: any = {
        question: question.trim(),
        top_k: topK,
      };
      if (docId.trim()) body.doc_id = docId.trim();

      const res = await fetch(`${API_BASE}/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "خطا در query");
      }
      const data: QueryResp = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>۲. پرس‌وجو از اسناد (Query)</h2>
      <p style={cardDescStyle}>
        سؤالت را بنویس تا بر اساس نزدیک‌ترین چانک‌های سند، پاسخ تولید شود.
      </p>

      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.75rem" }}>
        <div>
          <label style={labelStyle}>سؤال</label>
          <textarea
            style={{ ...inputStyle, minHeight: 70 }}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="مثلاً: جمع کل فاکتور چقدر است؟"
          />
        </div>

        <div style={fieldRowStyle}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Doc ID (اختیاری)</label>
            <input
              style={inputStyle}
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              placeholder="اگر خالی بگذاری، روی همه اسناد ایندکس‌شده جست‌وجو می‌کند"
            />
          </div>
          <div style={{ width: 120 }}>
            <label style={labelStyle}>Top K</label>
            <input
              type="number"
              style={inputStyle}
              value={topK}
              min={1}
              max={20}
              onChange={(e) => setTopK(Number(e.target.value) || 1)}
            />
          </div>
        </div>

        <button type="submit" style={primaryButtonStyle} disabled={loading}>
          {loading ? "در حال جست‌وجو..." : "ارسال پرس‌وجو"}
        </button>
      </form>

      {error && <div style={errorStyle}>{error}</div>}

      {result && (
        <div style={resultBoxStyle}>
          <div style={{ marginBottom: "0.5rem" }}>
            <strong>پاسخ:</strong>
          </div>
          <div style={{ marginBottom: "0.75rem" }}>{result.answer}</div>
          {result.citations?.length > 0 && (
            <details>
              <summary style={{ cursor: "pointer" }}>
                نمایش چانک‌های استفاده‌شده
              </summary>
              <div
                style={{
                  marginTop: "0.5rem",
                  maxHeight: 200,
                  overflow: "auto",
                }}
              >
                {result.citations.map((c, idx) => (
                  <div
                    key={idx}
                    style={{
                      borderTop: "1px solid #1f2937",
                      paddingTop: "0.5rem",
                      marginTop: "0.5rem",
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}
                  >
                    <div style={{ opacity: 0.7 }}>chunk_id: {c.chunk_id}</div>
                    <div>{c.text}</div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
};

// ------------- بخش Summarize -------------

const SummarizeSection: React.FC = () => {
  const [docId, setDocId] = useState("");
  const [topK, setTopK] = useState(20);
  const [result, setResult] = useState<SummaryResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docId.trim()) {
      setError("Doc ID را وارد کن.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const body = {
        doc_id: docId.trim(),
        top_k: topK,
      };

      const res = await fetch(`${API_BASE}/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "خطا در summarize");
      }
      const data = (await res.json()) as SummaryResp;
      setResult(data);
    } catch (err: any) {
      setError(err.message || "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>۳. خلاصه‌سازی سند</h2>
      <p style={cardDescStyle}>
        بر اساس چانک‌های مرتبط، یک خلاصه‌ی کلی از سند دریافت کن.
      </p>

      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.75rem" }}>
        <div style={fieldRowStyle}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Doc ID</label>
            <input
              style={inputStyle}
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              placeholder="Doc ID سندی که قبلاً ingest کرده‌ای"
            />
          </div>
          <div style={{ width: 120 }}>
            <label style={labelStyle}>Top K</label>
            <input
              type="number"
              style={inputStyle}
              value={topK}
              min={1}
              max={50}
              onChange={(e) => setTopK(Number(e.target.value) || 1)}
            />
          </div>
        </div>

        <button type="submit" style={primaryButtonStyle} disabled={loading}>
          {loading ? "در حال خلاصه‌سازی..." : "خلاصه‌سازی"}
        </button>
      </form>

      {error && <div style={errorStyle}>{error}</div>}

      {result && (
        <div style={resultBoxStyle}>
          <div style={{ marginBottom: "0.5rem" }}>
            <strong>خلاصه:</strong>
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{result.summary}</div>
        </div>
      )}
    </section>
  );
};

// ------------- بخش Extract -------------

const ExtractSection: React.FC = () => {
  const [docId, setDocId] = useState("");
  const [fieldsInput, setFieldsInput] = useState(
    "invoice_number,date,total_amount"
  );
  const [topK, setTopK] = useState(10);
  const [result, setResult] = useState<ExtractResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docId.trim()) {
      setError("Doc ID را وارد کن.");
      return;
    }

    const fields = fieldsInput
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);

    if (!fields.length) {
      setError("حداقل یک فیلد برای استخراج وارد کن.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const body = {
        doc_id: docId.trim(),
        fields,
        top_k: topK,
      };

      const res = await fetch(`${API_BASE}/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "خطا در extract");
      }
      const data = (await res.json()) as ExtractResp;
      setResult(data);
    } catch (err: any) {
      setError(err.message || "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>۴. استخراج فیلدها (مثلاً فاکتور)</h2>
      <p style={cardDescStyle}>
        نام فیلدهایی که می‌خواهی از سند استخراج شوند را به‌صورت کاما جدا وارد
        کن.
      </p>

      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.75rem" }}>
        <div style={fieldRowStyle}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Doc ID</label>
            <input
              style={inputStyle}
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              placeholder="Doc ID سند هدف"
            />
          </div>
          <div style={{ width: 120 }}>
            <label style={labelStyle}>Top K</label>
            <input
              type="number"
              style={inputStyle}
              value={topK}
              min={1}
              max={50}
              onChange={(e) => setTopK(Number(e.target.value) || 1)}
            />
          </div>
        </div>

        <div>
          <label style={labelStyle}>فیلدها (با کاما جدا)</label>
          <input
            style={inputStyle}
            value={fieldsInput}
            onChange={(e) => setFieldsInput(e.target.value)}
            placeholder="مثلاً: invoice_number,date,total_amount"
          />
        </div>

        <button type="submit" style={primaryButtonStyle} disabled={loading}>
          {loading ? "در حال استخراج..." : "استخراج فیلدها"}
        </button>
      </form>

      {error && <div style={errorStyle}>{error}</div>}

      {result && (
        <div style={resultBoxStyle}>
          <div style={{ marginBottom: "0.5rem" }}>
            <strong>نتیجهٔ استخراج:</strong>
          </div>
          <pre
            style={{
              background: "#020617",
              padding: "0.75rem",
              borderRadius: 8,
              fontSize: 12,
              maxHeight: 240,
              overflow: "auto",
            }}
          >
            {JSON.stringify(result.fields, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
};

// ------------- استایل‌های مشترک -------------

const cardStyle: React.CSSProperties = {
  background: "#020617",
  borderRadius: 16,
  padding: "1rem 1.1rem 1.2rem",
  border: "1px solid #1f2937",
};

const cardTitleStyle: React.CSSProperties = {
  fontSize: "1rem",
  fontWeight: 600,
  marginBottom: "0.25rem",
};

const cardDescStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#9ca3af",
  marginBottom: "0.75rem",
};

const fieldGroupStyle: React.CSSProperties = {
  display: "grid",
  gap: "0.25rem",
};

const fieldRowStyle: React.CSSProperties = {
  display: "flex",
  gap: "0.75rem",
  flexWrap: "wrap",
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#9ca3af",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  borderRadius: 8,
  border: "1px solid #1f2937",
  padding: "0.45rem 0.6rem",
  background: "#020617",
  color: "#e5e7eb",
  fontSize: 13,
};

const primaryButtonStyle: React.CSSProperties = {
  borderRadius: 999,
  padding: "0.45rem 0.9rem",
  border: "none",
  fontSize: 13,
  fontWeight: 500,
  cursor: "pointer",
  background:
    "linear-gradient(135deg, rgba(56,189,248,1), rgba(129,140,248,1))",
  color: "#020617",
};

const errorStyle: React.CSSProperties = {
  marginTop: "0.5rem",
  padding: "0.5rem 0.75rem",
  borderRadius: 8,
  background: "#450a0a",
  color: "#fecaca",
  fontSize: 12,
};

const resultBoxStyle: React.CSSProperties = {
  marginTop: "0.75rem",
  padding: "0.6rem 0.75rem",
  borderRadius: 8,
  background: "#020617",
  border: "1px solid #1f2937",
  fontSize: 13,
};

export default App;
