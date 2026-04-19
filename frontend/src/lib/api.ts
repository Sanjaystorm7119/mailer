import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:8000" });

export interface Contact {
  _id: string;
  name: string;
  email: string;
  group: string;
}

export interface EmailLog {
  _id: string;
  to: string;
  subject: string;
  status: "sent" | "failed";
  error?: string;
  sent_at: string;
  job_id?: string;
}

export interface BulkJob {
  _id: string;
  subject: string;
  body: string;
  recipient_group: string;
  scheduled: boolean;
  status: string;
  sent_count: number;
  failed_count: number;
  created_at: string;
  completed_at?: string;
}

export const emailsApi = {
  send: (to: string, subject: string, body: string) =>
    api.post("/api/emails/send", { to, subject, body }),
  logs: (skip = 0, limit = 50) =>
    api.get<{ data: EmailLog[] }>(`/api/emails/logs?skip=${skip}&limit=${limit}`),
};

export const contactsApi = {
  list: (group?: string) =>
    api.get<{ data: Contact[] }>(`/api/contacts${group ? `?group=${group}` : ""}`),
  add: (name: string, email: string, group = "default") =>
    api.post("/api/contacts", { name, email, group }),
  remove: (id: string) => api.delete(`/api/contacts/${id}`),
};

export const scheduleApi = {
  create: (to: string, subject: string, body: string, repeat_count: number, interval_minutes: number) =>
    api.post("/api/emails/schedule", { to, subject, body, repeat_count, interval_minutes }),
  list: () => api.get<{ data: { _id: string; to: string; subject: string; active: boolean; created_at: string }[] }>("/api/emails/schedule"),
  remove: (id: string) => api.delete(`/api/emails/schedule/${id}`),
};

export const jobsApi = {
  create: (subject: string, body: string, group: string, scheduled: boolean, repeat_count: number, interval_minutes: number) =>
    api.post(`/api/jobs?scheduled=${scheduled}`, {
      subject,
      body,
      recipient_group: group,
      repeat_count,
      interval_minutes,
    }),
  list: () => api.get<{ data: BulkJob[] }>("/api/jobs"),
  trigger: (jobId: string) => api.post(`/api/jobs/${jobId}/trigger`),
};
