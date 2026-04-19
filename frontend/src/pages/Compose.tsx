import { useState } from "react";
import { Send, Users, Clock } from "lucide-react";
import RichEditor from "../components/RichEditor";
import { emailsApi, jobsApi, contactsApi, scheduleApi } from "../lib/api";
import type { Contact } from "../lib/api";
import clsx from "clsx";

interface ComposeProps {
  addToast: (type: "success" | "error", msg: string) => void;
}

const INTERVAL_OPTIONS = [
  { label: "1 min", value: 1 },
  { label: "5 min", value: 5 },
  { label: "10 min", value: 10 },
  { label: "30 min", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "6 hours", value: 360 },
  { label: "Custom", value: 0 },
];

function ScheduleControls({
  repeatCount,
  setRepeatCount,
  intervalMinutes,
  setIntervalMinutes,
}: {
  repeatCount: number;
  setRepeatCount: (v: number) => void;
  intervalMinutes: number;
  setIntervalMinutes: (v: number) => void;
}) {
  const isCustom = !INTERVAL_OPTIONS.find((o) => o.value === intervalMinutes && o.value !== 0);
  const selectValue = isCustom ? 0 : intervalMinutes;

  function handleSelectChange(v: number) {
    if (v !== 0) setIntervalMinutes(v);
  }

  return (
    <div className="flex flex-wrap gap-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div className="flex-1 min-w-[140px]">
        <label className="block text-xs font-medium text-slate-500 mb-1.5">Every</label>
        <div className="flex gap-2">
          <select
            value={selectValue}
            onChange={(e) => handleSelectChange(Number(e.target.value))}
            className="flex-1 px-2 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {INTERVAL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {(selectValue === 0 || isCustom) && (
            <input
              type="number"
              min={1}
              value={intervalMinutes}
              onChange={(e) => setIntervalMinutes(Math.max(1, parseInt(e.target.value) || 1))}
              placeholder="min"
              className="w-20 px-2 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          )}
        </div>
      </div>
      <div className="min-w-[120px]">
        <label className="block text-xs font-medium text-slate-500 mb-1.5">
          Times <span className="text-slate-400">(0 = unlimited)</span>
        </label>
        <input
          type="number"
          min={0}
          value={repeatCount}
          onChange={(e) => setRepeatCount(Math.max(0, parseInt(e.target.value) || 0))}
          className="w-full px-2 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        />
      </div>
    </div>
  );
}

export default function Compose({ addToast }: ComposeProps) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [group, setGroup] = useState("default");
  const [showSchedule, setShowSchedule] = useState(false);
  const [repeatCount, setRepeatCount] = useState(0);
  const [intervalMinutes, setIntervalMinutes] = useState(1);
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

  function reset() {
    setTo("");
    setSubject("");
    setBody("");
    setRepeatCount(0);
    setIntervalMinutes(1);
    setShowSchedule(false);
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
        if (showSchedule) {
          await scheduleApi.create(to, subject, body, repeatCount, intervalMinutes);
          const timesLabel = repeatCount > 0 ? `${repeatCount}×` : "∞";
          addToast("success", `Scheduled to ${to} — every ${intervalMinutes} min, ${timesLabel}`);
        } else {
          const res = await emailsApi.send(to, subject, body);
          if (res.data.success) addToast("success", `Email sent to ${to}`);
          else addToast("error", "Send failed");
        }
      } else {
        const res = await jobsApi.create(subject, body, group, showSchedule, repeatCount, intervalMinutes);
        const jobId = res.data.data?.job_id;
        if (showSchedule) {
          const timesLabel = repeatCount > 0 ? `${repeatCount}×` : "∞";
          addToast("success", `Bulk scheduled — every ${intervalMinutes} min, ${timesLabel} (ID: ${jobId})`);
        } else {
          addToast("success", `Bulk send started (ID: ${jobId})`);
        }
      }
      reset();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      addToast("error", msg);
    } finally {
      setLoading(false);
    }
  }

  const groups = [...new Set(contacts.map((c) => c.group))];

  const scheduleLabel = (() => {
    if (!showSchedule) return mode === "single" ? "Send Email" : "Send to All";
    const times = repeatCount > 0 ? `${repeatCount}×` : "∞";
    return `Schedule — every ${intervalMinutes}min, ${times}`;
  })();

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">New Message</h2>
          <div className="flex bg-slate-100 rounded-lg p-0.5 gap-0.5">
            {(["single", "bulk"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setShowSchedule(false); if (m === "bulk") loadContacts(); }}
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

          {/* Schedule toggle */}
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showSchedule}
              onChange={(e) => setShowSchedule(e.target.checked)}
              className="rounded border-slate-300"
            />
            <Clock size={13} className="text-slate-500" />
            <span>Schedule recurring send</span>
          </label>

          {showSchedule && (
            <ScheduleControls
              repeatCount={repeatCount}
              setRepeatCount={setRepeatCount}
              intervalMinutes={intervalMinutes}
              setIntervalMinutes={setIntervalMinutes}
            />
          )}

          <button
            onClick={handleSend}
            disabled={loading}
            className={clsx(
              "w-full flex items-center justify-center gap-2 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors",
              showSchedule
                ? "bg-slate-700 hover:bg-slate-800 disabled:bg-slate-400"
                : "bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400"
            )}
          >
            {showSchedule ? <Clock size={14} /> : <Send size={14} />}
            {loading ? "Sending..." : scheduleLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
