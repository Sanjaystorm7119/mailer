import { useState } from "react";
import { Mail, Users, Briefcase, FileText } from "lucide-react";
import clsx from "clsx";
import Compose from "./pages/Compose";
import Contacts from "./pages/Contacts";
import Jobs from "./pages/Jobs";
import Logs from "./pages/Logs";
import { ToastContainer } from "./components/Toast";
import { useToast } from "./hooks/useToast";

type Page = "compose" | "contacts" | "jobs" | "logs";

const nav: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: "compose", label: "Compose", icon: <Mail size={15} /> },
  { id: "contacts", label: "Contacts", icon: <Users size={15} /> },
  { id: "jobs", label: "Jobs", icon: <Briefcase size={15} /> },
  { id: "logs", label: "Logs", icon: <FileText size={15} /> },
];

export default function App() {
  const [page, setPage] = useState<Page>("compose");
  const { toasts, addToast, dismiss } = useToast();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-56 bg-white border-r border-slate-100 flex flex-col py-6 px-3 shrink-0">
        <div className="px-3 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
              <Mail size={14} className="text-white" />
            </div>
            <span className="font-semibold text-slate-800 text-sm">Mailer</span>
          </div>
        </div>
        <nav className="space-y-0.5">
          {nav.map((item) => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={clsx(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all text-left",
                page === item.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {page === "compose" && <Compose addToast={addToast} />}
        {page === "contacts" && <Contacts addToast={addToast} />}
        {page === "jobs" && <Jobs addToast={addToast} />}
        {page === "logs" && <Logs addToast={addToast} />}
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
