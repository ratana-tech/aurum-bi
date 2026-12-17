import { useRef, useState } from "react";
import { Download, FileJson, Upload } from "lucide-react";
import { downloadJsonBackup, downloadTradesCsv, restoreBackup } from "@/lib/dataManagement";

export function DataManagement() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  const restore = async (file: File) => {
    setMessage(""); setError("");
    try {
      const parsed = JSON.parse(await file.text());
      const result = restoreBackup(parsed);
      setMessage(`Restored ${result.trades} trades and ${result.monthly} monthly datasets. Refresh to load the restored data.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not restore this backup.");
    }
  };

  return <section className="card p-4 sm:p-6" aria-labelledby="data-management-title">
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#35c8e4]/10 text-[#35c8e4]"><FileJson size={19} /></span>
      <div><h3 id="data-management-title" className="text-lg font-semibold">Data backup & export</h3><p className="mt-1 text-sm text-[#8ea4bd]">Download your browser-saved journal before clearing site data or changing devices.</p></div>
    </div>
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      <button onClick={downloadTradesCsv} className="flex items-center justify-center gap-2 rounded-lg border border-[#29445f] px-3 py-3 text-sm font-semibold text-[#dce9f5] hover:border-[#35c8e4]"><Download size={16} /> Export trades CSV</button>
      <button onClick={downloadJsonBackup} className="flex items-center justify-center gap-2 rounded-lg border border-[#29445f] px-3 py-3 text-sm font-semibold text-[#dce9f5] hover:border-[#35c8e4]"><FileJson size={16} /> Download JSON backup</button>
      <button onClick={() => inputRef.current?.click()} className="flex items-center justify-center gap-2 rounded-lg bg-[#e9b949] px-3 py-3 text-sm font-semibold text-[#151007]"><Upload size={16} /> Restore JSON backup</button>
    </div>
    <input ref={inputRef} type="file" accept="application/json,.json" className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) void restore(file); event.target.value = ""; }} />
    {message && <p className="mt-3 text-xs text-[#2bd897]" role="status">{message}</p>}
    {error && <p className="mt-3 text-xs text-[#ff6b7a]" role="alert">{error}</p>}
    <p className="mt-3 text-xs leading-5 text-[#8ea4bd]">Import replaces local journal/settings data only after the file passes validation. Server-synced records remain in the database and are not deleted by this browser restore.</p>
  </section>;
}
