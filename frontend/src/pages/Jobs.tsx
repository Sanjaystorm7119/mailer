import { useState, useEffect } from "react";
import { Play, RefreshCw, Clock, CheckCircle, XCircle, Loader } from "lucide-react";
import { jobsApi, type BulkJob } from "../lib/api";
import clsx from "clsx";

interface JobsProps {
  addToast: (type: "success" | "error", msg: string) => void;
}

const statusIcon: Record<string, React.ReactNode> = {
  pending: <Clock size={13} className="text-amber-500" />,
  running: <Loader size={13} className="text-blue-500 animate-spin" />,
  done: <CheckCircle size={13} className="text-emerald-500" />,
  failed: <XCircle size={13} className="text-red-500" />,
};

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-100",
  running: "bg-blue-50 text-blue-700 border-blue-100",
  done: "bg-emerald-50 text-emerald-700 border-emerald-100",
  failed: "bg-red-50 text-red-700 border-red-100",
};

export default function Jobs({ addToast }: JobsProps) {
  const [jobs, setJobs] = useState<BulkJob[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    try {
      const res = await jobsApi.list();
      setJobs(res.data.data);
    } catch {
      addToast("error", "Failed to load jobs");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function trigger(jobId: string) {
    try {
      await jobsApi.trigger(jobId);
      addToast("success", "Job triggered");
      setTimeout(load, 1000);
    } catch {
      addToast("error", "Failed to trigger job");
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">Bulk Jobs</h2>
        <button onClick={load} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors">
          <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-12 text-slate-400 bg-white rounded-2xl border border-slate-100">
          <p className="text-sm">No jobs yet. Create a bulk send from Compose.</p>
        </div>
      ) : (
        jobs.map((job) => (
          <div key={job._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={clsx("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border font-medium", statusStyle[job.status] || "bg-slate-50 text-slate-600 border-slate-100")}>
                      {statusIcon[job.status]}
                      {job.status}
                    </span>
                    {job.scheduled && <span className="text-xs text-slate-400 border border-slate-200 px-2 py-0.5 rounded-full">scheduled</span>}
                  </div>
                  <p className="font-medium text-slate-800 text-sm truncate">{job.subject}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Group: {job.recipient_group}</p>
                </div>
                {(job.status === "pending" || job.status === "done") && (
                  <button onClick={() => trigger(job._id)}
                    className="shrink-0 flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors font-medium">
                    <Play size={11} /> Run Now
                  </button>
                )}
              </div>

              {(job.sent_count > 0 || job.failed_count > 0) && (
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-50">
                  <span className="text-xs text-emerald-600 font-medium">{job.sent_count} sent</span>
                  <span className="text-xs text-red-500 font-medium">{job.failed_count} failed</span>
                  <span className="text-xs text-slate-400 ml-auto">
                    {new Date(job.created_at).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
