# Mailer

A self-hosted email tool for sending single and bulk emails via Gmail SMTP, with contact management and scheduled delivery. Built with React, FastAPI, and MongoDB Atlas.

---

## Features

- **Compose & send** single emails with a rich-text editor (bold, italic, underline, lists)
- **Bulk email** — send to a named contact group in one click
- **Scheduled jobs** — queue a job to run automatically every N hours (default: 8)
- **Contacts** — add/remove recipients, organise them into groups
- **Logs** — full send history with status, timestamps, and error details
- **Jobs** — track bulk job progress (sent count, failed count, status)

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
│   ├── .env              # Secrets — never committed (see .env.example)
│   ├── .env.example      # Template for required variables
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # RichEditor, Toast
│   │   ├── hooks/        # useToast
│   │   ├── lib/          # axios API client
│   │   └── pages/        # Compose, Contacts, Jobs, Logs
│   └── package.json
├── MIGRATION.md          # Full setup guide for a new machine
└── README.md
```

---

## Quick start

### 1. Backend

```bash
cd mailer/backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # then fill in your values
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend

```bash
cd mailer/frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Configuration

All secrets live in `backend/.env`. Copy `backend/.env.example` and fill in:

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB Atlas connection string |
| `GMAIL_USER` | Gmail address used as sender |
| `GMAIL_APP_PASSWORD` | 16-char Google App Password (not your login password) |
| `SCHEDULER_INTERVAL_HOURS` | How often scheduled jobs run (default: `8`) |
| `FRONTEND_URL` | Frontend origin, informational (default: `http://localhost:5173`) |

> **Password with special characters?** URL-encode them in `MONGO_URI`.  
> `@` → `%40`, `#` → `%23`, `!` → `%21`

> **Gmail App Password:** requires 2FA enabled on the account.  
> Generate one at https://myaccount.google.com/apppasswords.

See [MIGRATION.md](./MIGRATION.md) for the full step-by-step setup on a new machine.

---

## API endpoints

### Emails
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/emails/send` | Send a single email |
| `GET` | `/api/emails/logs` | Fetch send history (`?skip=&limit=`) |

### Contacts
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/contacts` | List contacts (`?group=`) |
| `POST` | `/api/contacts` | Add a contact |
| `DELETE` | `/api/contacts/{id}` | Remove a contact |

### Jobs
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/jobs` | Create a bulk job (`?scheduled=true/false`) |
| `GET` | `/api/jobs` | List all jobs |
| `POST` | `/api/jobs/{id}/trigger` | Manually re-trigger a job |

### Health
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness check |

---

## CORS

Allowed origins are set in `backend/app/main.py`. The defaults are:

```
http://localhost:5173
http://localhost:5174
http://localhost:5175
```

Add your frontend URL here if it runs on a different port or domain.
