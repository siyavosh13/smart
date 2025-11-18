import { useState } from "react";
import Button from "../components/Button";
import { queryDocs } from "../lib/api";

export default function Query() {
  const [q, setQ] = useState("");
  const [docId, setDocId] = useState("");
  const [topk, setTopk] = useState(4);
  const [out, setOut] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    setLoading(true);
    setOut(null);
    try {
      const res = await queryDocs(q, topk, docId.trim() || undefined);
      setOut(res);
    } catch (e: any) {
      setOut({ error: e.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="bg-white rounded-xl border border-gray-200 p-6 grid gap-3">
        <textarea
          className="w-full min-h-[120px] px-3 py-2 rounded-lg border border-gray-300"
          placeholder="سؤال شما..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-sm text-gray-600">Doc ID (اختیاری)</label>
            <input
              className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-300"
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm text-gray-600">Top-K</label>
            <input
              type="number"
              min={1}
              max={10}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-300"
              value={topk}
              onChange={(e) => setTopk(+e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button onClick={go} disabled={!q || loading}>
              {loading ? "در حال پردازش..." : "بپرس!"}
            </Button>
          </div>
        </div>
      </div>
      {out && (
        <pre className="bg-black text-green-200 rounded-xl p-4 overflow-auto text-sm">
          {JSON.stringify(out, null, 2)}
        </pre>
      )}
    </div>
  );
}
