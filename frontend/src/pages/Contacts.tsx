import { useState, useEffect } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { contactsApi, type Contact } from "../lib/api";

interface ContactsProps {
  addToast: (type: "success" | "error", msg: string) => void;
}

export default function Contacts({ addToast }: ContactsProps) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [group, setGroup] = useState("default");
  const [loading, setLoading] = useState(false);

  async function load() {
    try {
      const res = await contactsApi.list();
      setContacts(res.data.data);
    } catch {
      addToast("error", "Failed to load contacts");
    }
  }

  useEffect(() => { load(); }, []);

  async function handleAdd() {
    if (!name.trim() || !email.trim()) { addToast("error", "Name and email required"); return; }
    setLoading(true);
    try {
      await contactsApi.add(name, email, group || "default");
      addToast("success", `${name} added`);
      setName(""); setEmail(""); setGroup("default");
      await load();
    } catch {
      addToast("error", "Failed to add contact");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    try {
      await contactsApi.remove(id);
      addToast("success", `${name} removed`);
      setContacts((prev) => prev.filter((c) => c._id !== id));
    } catch {
      addToast("error", "Failed to delete");
    }
  }

  const groups = [...new Set(contacts.map((c) => c.group))];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Add Contact</h2>
        </div>
        <div className="p-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" type="email"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          </div>
          <input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Group (e.g. default, marketing)"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          <button onClick={handleAdd} disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={14} /> Add Contact
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No contacts yet</p>
        </div>
      ) : (
        groups.map((g) => (
          <div key={g} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">{g}</span>
              <span className="text-xs text-slate-400">{contacts.filter(c => c.group === g).length} contacts</span>
            </div>
            <div className="divide-y divide-slate-50">
              {contacts.filter(c => c.group === g).map((c) => (
                <div key={c._id} className="flex items-center justify-between px-6 py-3 hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.email}</p>
                  </div>
                  <button onClick={() => handleDelete(c._id, c.name)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
