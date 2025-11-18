import { useState } from "react";
import Button from "../components/Button";
import { extractFields } from "../lib/api";

export default function Extract() {
  const [docId, setDocId] = useState("");
  const [schema, setSchema] = useState(
    '{\n  "invoice_number": "string",\n  "total": "number",\n  "due_date": "string"\n}'
  );
  const [out, setOut] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    setLoading(true);
    setOut(null);
    try {
      const obj = JSON.parse(schema);
      const res = await extractFields(docId.trim(), obj);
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
        <div>
          <label className="text-sm text-gray-600">Doc ID</label>
          <input
            className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-300"
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
          />
        </div>
        <textarea
          className="w-full min-h-[160px] px-3 py-2 rounded-lg border border-gray-300 font-mono"
          value={schema}
          onChange={(e) => setSchema(e.target.value)}
        />
        <Button onClick={go} disabled={!docId || loading}>
          {loading ? "در حال استخراج..." : "استخراج کن"}
        </Button>
      </div>
      {out && (
        <pre className="bg-black text-green-200 rounded-xl p-4 overflow-auto text-sm">
          {JSON.stringify(out, null, 2)}
        </pre>
      )}
    </div>
  );
}
