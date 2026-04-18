import { useState } from "react";
import { Send, Users } from "lucide-react";
import RichEditor from "../components/RichEditor";
import { emailsApi, jobsApi, contactsApi } from "../lib/api";
import type { Contact } from "../lib/api";
import clsx from "clsx";

interface ComposeProps {
  addToast: (type: "success" | "error", msg: string) => void;
}

export default function Compose({ addToast }: ComposeProps) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [group, setGroup] = useState("default");
  const [scheduled, setScheduled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoaded, setContactsLoaded] = useState(false);

  async function loadContacts() {
    if (contactsLoaded) return;
    try {
      const res = await contactsApi.list();
      setContacts(res.data.data);
      const groups = [...new Set(res.data.data.map((c) => c.group))];
      if (groups.length > 0) setGroup(groups[0]);
      setContactsLoaded(true);
    } catch {
      addToast("error", "Failed to load contacts");
    }
  }

  async function handleSend() {
    if (!subject.trim() || !body.trim()) {
      addToast("error", "Subject and body are required");
      return;
    }
    setLoading(true);
    try {
      if (mode === "single") {
        if (!to.trim()) { addToast("error", "Recipient email required"); setLoading(false); return; }
        const res = await emailsApi.send(to, subject, body);
        if (res.data.success) addToast("success", `Email sent to ${to}`);
        else addToast("error", "Send failed");
        setTo("");
      } else {
        const res = await jobsApi.create(subject, body, group, scheduled);
        const jobId = res.data.data?.job_id;
        addToast("success", scheduled ? `Scheduled bulk job created (ID: ${jobId})` : `Bulk send started (ID: ${jobId})`);
      }
      setSubject("");
      setBody("");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      addToast("error", msg);
    } finally {
      setLoading(false);
    }
  }

  const groups = [...new Set(contacts.map((c) => c.group))];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">New Message</h2>
          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
            {(["single", "bulk"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); if (m === "bulk") loadContacts(); }}
                className={clsx(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-all capitalize",
                  mode === m ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {m === "single" ? "Single" : <span className="flex items-center gap-1"><Users size={12} />Bulk</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-4">
          {mode === "single" ? (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">To</label>
              <input
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="recipient@example.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-all"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Recipient Group</label>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {groups.length === 0 && <option value="default">default</option>}
                  {groups.map((g) => <option key={g} value={g}>{g} ({contacts.filter(c => c.group === g).length} contacts)</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduled}
                  onChange={(e) => setScheduled(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Schedule (send every 8 hours)</span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Message</label>
            <RichEditor value={body} onChange={setBody} />
          </div>

          <button
            onClick={handleSend}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
          >
            <Send size={14} />
            {loading ? "Sending..." : mode === "bulk" ? (scheduled ? "Schedule Bulk Send" : "Send to All") : "Send Email"}
          </button>
        </div>
      </div>
    </div>
  );
}
