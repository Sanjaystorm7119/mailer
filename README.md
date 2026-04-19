# Mailer

A self-hosted email tool for sending single and bulk emails via Gmail SMTP, with contact management, recurring scheduled delivery, and full send logs. Built with React, FastAPI, and MongoDB Atlas.

---

## Features

- **Compose & send** single emails with a rich-text editor (bold, italic, underline, lists)
- **Bulk email** — send to a named contact group in one click
- **Recurring schedules** — set any interval (1 min → 6 hours) and how many times to send, for both single and bulk modes
- **Contacts** — add/remove recipients, organise them into groups
- **Logs** — full send history with status, timestamps, and error details
- **Jobs** — track bulk job progress (sent count, failed count, status, runs)

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TipTap |
| Backend | Python 3.11+, FastAPI, Uvicorn |
| Database | MongoDB Atlas (Motor async driver) |
| Email | Gmail SMTP via aiosmtplib (STARTTLS, port 587) |
| Scheduler | APScheduler (AsyncIOScheduler embedded in FastAPI) |

---

## Prerequisites

| Requirement | Notes |
|-------------|-------|
| Python 3.11+ | `python --version` |
| Node.js 18+ | `node --version` |
| MongoDB Atlas account | Free tier works — [cloud.mongodb.com](https://cloud.mongodb.com) |
| Gmail account with 2FA | Needed to generate an App Password |

---

## Quick start

### 1. Clone

```bash
git clone <repo-url>
cd mailer
```

### 2. Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # fill in your values (see Configuration below)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

You should see:
```
MongoDB connected OK
INFO: Application startup complete.
```

### 3. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (or whichever port Vite picks).

---

## Configuration

Copy `backend/.env.example` to `backend/.env` and fill in every value:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mailer?retryWrites=true&w=majority&appName=<AppName>
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
SCHEDULER_INTERVAL_MINUTES=1
FRONTEND_URL=http://localhost:5173
```

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB Atlas connection string — copy from Atlas → Connect → Drivers |
| `GMAIL_USER` | Gmail address used as the sender |
| `GMAIL_APP_PASSWORD` | 16-char Google App Password (not your login password) |
| `SCHEDULER_INTERVAL_MINUTES` | How often the scheduler ticks in minutes (default: `1`) |
| `FRONTEND_URL` | Frontend origin for CORS (default: `http://localhost:5173`) |

### Getting a Gmail App Password

1. Enable 2-Step Verification on your Google account
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Create a new App Password — copy the 16-character code into `GMAIL_APP_PASSWORD`

### MongoDB Atlas setup

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a database user under **Database Access**
3. Whitelist your IP (or `0.0.0.0/0` for dev) under **Network Access**
4. Copy the connection string from **Connect → Drivers** into `MONGO_URI`

> **Special characters in password?** URL-encode them: `@` → `%40`, `#` → `%23`, `!` → `%21`

---

## How scheduling works

Both **Single** and **Bulk** compose modes have a "Schedule recurring send" checkbox that reveals:

- **Every** — interval between sends: 1 min, 5 min, 10 min, 30 min, 1 hour, 6 hours, or custom minutes
- **Times** — how many times to send (0 = unlimited, runs until manually deleted)

The backend scheduler ticks every `SCHEDULER_INTERVAL_MINUTES`. Each schedule stores its own `next_run_at` timestamp and only fires when due — multiple items on different intervals are all handled by one scheduler tick.

---

## API reference

### Emails
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/emails/send` | Send a single email immediately |
| `GET` | `/api/emails/logs` | Fetch send history (`?skip=&limit=`) |
| `POST` | `/api/emails/schedule` | Create a recurring single-email schedule |
| `GET` | `/api/emails/schedule` | List all single-email schedules |
| `DELETE` | `/api/emails/schedule/{id}` | Delete a schedule (stops recurrence) |

### Contacts
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/contacts` | List contacts (`?group=`) |
| `POST` | `/api/contacts` | Add a contact `{name, email, group}` |
| `DELETE` | `/api/contacts/{id}` | Remove a contact |

### Jobs (bulk)
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/jobs` | Create a bulk job (`?scheduled=true/false`) |
| `GET` | `/api/jobs` | List all jobs |
| `POST` | `/api/jobs/{id}/trigger` | Manually trigger a pending job |

### Health
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness check — returns `{"status":"ok"}` |

---

## Project structure

```
mailer/
├── backend/
│   ├── app/
│   │   ├── api/          # Route handlers (emails, contacts, jobs)
│   │   ├── core/         # Config (pydantic-settings), SMTP client
│   │   ├── db/           # Motor connection, repository functions
│   │   ├── models/       # Pydantic schemas
│   │   ├── services/     # Email service, APScheduler
│   │   └── main.py       # FastAPI app, lifespan, CORS
│   ├── .env              # Secrets — never committed
│   ├── .env.example      # Template — copy this to .env
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # RichEditor, Toast
│   │   ├── lib/          # axios API client
│   │   └── pages/        # Compose, Contacts, Jobs, Logs
│   └── package.json
└── README.md
```

---

## CORS

If your frontend runs on a different port or domain, add it to `allow_origins` in `backend/app/main.py`:

```python
allow_origins=["http://localhost:5173", "http://yourdomain.com"],
```

---

## Common issues

| Symptom | Fix |
|---------|-----|
| `MongoDB connection failed: bad auth` | Wrong password or username — verify in Atlas → Database Access |
| `MongoDB connection failed: timeout` | IP not whitelisted — add it in Atlas → Network Access |
| `ModuleNotFoundError: No module named 'motor'` | Run `pip install -r requirements.txt` inside the activated venv |
| `ImportError: email-validator is not installed` | Run `pip install "pydantic[email]"` — already in `requirements.txt` |
| Frontend shows 503 on send | Backend DB not connected — check startup logs for the MongoDB error |
| Vite picks port 5174/5175 | Port 5173 in use — update `FRONTEND_URL` in `.env` to match |
