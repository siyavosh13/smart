import { useState } from "react";
import FileDrop from "../components/FileDrop";
import Button from "../components/Button";
import { ingestFile } from "../lib/api";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [docId, setDocId] = useState("");
  const [out, setOut] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    if (!file) return;
    setLoading(true);
    setOut(null);
    try {
      const res = await ingestFile(file, docId.trim() || undefined);
      setOut(res);
    } catch (e: any) {
      setOut({ error: e.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="mb-3">
          <label className="text-sm text-gray-600">Doc ID (اختیاری)</label>
          <input
            className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-300"
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
            placeholder="مثلاً invoice-2025-001"
          />
        </div>
        <FileDrop onFile={setFile} />
        <div className="mt-4">
          <Button onClick={go} disabled={!file || loading}>
            {loading ? "در حال آپلود..." : "ایندکس کن"}
          </Button>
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
