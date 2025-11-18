import { useState } from "react";
import Button from "../components/Button";
import { summarizeDoc } from "../lib/api";

export default function Summarize() {
  const [docId, setDocId] = useState("");
  const [mode, setMode] = useState("auto");
  const [out, setOut] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    setLoading(true);
    setOut(null);
    try {
      const res = await summarizeDoc(docId.trim(), mode);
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
        <div>
          <label className="text-sm text-gray-600">Mode</label>
          <select
            className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-300"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="auto">auto</option>
            <option value="bullets">bullets</option>
            <option value="short">short</option>
            <option value="detailed">detailed</option>
          </select>
        </div>
        <Button onClick={go} disabled={!docId || loading}>
          {loading ? "در حال خلاصه‌سازی..." : "خلاصه کن"}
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
