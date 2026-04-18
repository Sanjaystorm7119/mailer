# Migration Guide

Everything needed to run this project on a new machine with different credentials.

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.11+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | bundled with Node |

---

## 1. Backend setup

### 1a. Create virtual environment and install dependencies

```bash
cd mailer/backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 1b. Create the `.env` file

Copy the template below and fill in your own values. **Never commit this file.**

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mailer?retryWrites=true&w=majority
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
SCHEDULER_INTERVAL_HOURS=8
FRONTEND_URL=http://localhost:5173
```

See sections 3 and 4 below for how to obtain each value.

### 1c. Start the backend

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Confirm it works:

```bash
curl http://localhost:8000/health
# expected: {"status":"ok"}
```

---

## 2. Frontend setup

### 2a. Install dependencies

```bash
cd mailer/frontend
npm install
```

### 2b. Check the API base URL

Open `src/lib/api.ts` line 3:

```ts
const api = axios.create({ baseURL: "http://localhost:8000" });
```

If your backend runs on a different host or port, update this value.

### 2c. Start the frontend

```bash
npm run dev
```

Vite will print the local URL (usually `http://localhost:5173`).

---

## 3. MongoDB Atlas — new credentials

1. Go to https://cloud.mongodb.com and create a free account (or log in).
2. Create a new project and a free **M0** cluster.
3. Under **Database Access**, add a new database user:
   - Authentication: Password
   - Role: `Atlas Admin` (or `readWrite` on the `mailer` database)
   - Note: if the password contains special characters (`@`, `#`, `!`, etc.) you **must** URL-encode them.
     - `@` → `%40`, `#` → `%23`, `!` → `%21`
     - Example: password `pass@word` → URI uses `pass%40word`
4. Under **Network Access**, add your IP (or `0.0.0.0/0` for any IP during development).
5. Click **Connect → Drivers** on your cluster to copy the connection string. Replace `<password>` with your URL-encoded password.

Set the result as `MONGO_URI` in `backend/.env`.

---

## 4. Gmail App Password

Standard Gmail passwords do not work. You need an **App Password** (16-character code).

Requirements: the Google account must have 2-Step Verification enabled.

1. Go to https://myaccount.google.com/apppasswords
2. App name: anything (e.g. `mailer`)
3. Copy the generated 16-character code (spaces are optional, both formats work).

Set these in `backend/.env`:

```env
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
```

The SMTP settings themselves (`smtp.gmail.com:587`, STARTTLS) are fixed in code and do not need changing.

---

## 5. CORS — if frontend port changes

The allowed origins are hardcoded in `backend/app/main.py`:

```python
allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
```

If Vite starts on a different port (e.g. `5176`) or you deploy the frontend to a real domain, add that origin to this list.

---

## 6. Environment variable reference

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGO_URI` | Yes | Full MongoDB Atlas connection string |
| `GMAIL_USER` | Yes | Gmail address used as sender |
| `GMAIL_APP_PASSWORD` | Yes | 16-char Google App Password (not your login password) |
| `SCHEDULER_INTERVAL_HOURS` | No (default: 8) | How often the scheduler re-runs pending jobs |
| `FRONTEND_URL` | No (default: http://localhost:5173) | Informational — see CORS note in section 5 |

---

## 7. Checklist

- [ ] Python venv created and `pip install -r requirements.txt` run
- [ ] `backend/.env` created with your MongoDB URI and Gmail credentials
- [ ] MongoDB Atlas: database user created, IP whitelisted
- [ ] Gmail: 2FA enabled, App Password generated
- [ ] `npm install` run in `frontend/`
- [ ] Backend health check passes (`curl http://localhost:8000/health`)
- [ ] Frontend loads at `http://localhost:5173`
- [ ] CORS origins updated in `main.py` if frontend port differs
