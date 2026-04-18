import { useState, useEffect } from "react";
import { RefreshCw, CheckCircle, XCircle, Mail } from "lucide-react";
import { emailsApi, type EmailLog } from "../lib/api";

interface LogsProps {
  addToast: (type: "success" | "error", msg: string) => void;
}

export default function Logs({ addToast }: LogsProps) {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    try {
      const res = await emailsApi.logs();
      setLogs(res.data.data);
    } catch {
      addToast("error", "Failed to load logs");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">Email Logs</h2>
        <button onClick={load} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors">
          <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-12 text-slate-400 bg-white rounded-2xl border border-slate-100">
          <Mail size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No emails sent yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-50">
          {logs.map((log) => (
            <div key={log._id} className="flex items-start gap-3 px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="mt-0.5 shrink-0">
                {log.status === "sent"
                  ? <CheckCircle size={15} className="text-emerald-500" />
                  : <XCircle size={15} className="text-red-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800 truncate">{log.subject}</p>
                  <span className="text-xs text-slate-400 shrink-0">{new Date(log.sent_at).toLocaleString()}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">To: {log.to}</p>
                {log.error && <p className="text-xs text-red-500 mt-1 truncate">{log.error}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
