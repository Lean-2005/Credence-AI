# Credence AI

**Explainable Multilingual Multimodal News Credibility Analysis, Evidence Retrieval & Source Verification System**

A final-year engineering major project. The core research contribution is the **CEFE (Credence Evidence
Fusion Engine)** — a domain-adaptive algorithm that fuses seven independent credibility signals (text,
image-text consistency, evidence agreement, source reliability, claim verification, provenance/timing,
and propagation signal) with weights that change based on content domain, evidence age, and evidence
quality — instead of one fixed formula for every article.

```
credence-ai/
├── backend/     Flask API — the full pipeline + auth + database
└── frontend/    React + Tailwind + Framer Motion + Three.js UI
```

---

## 1. Quick start (local development)

You need **Python 3.10+**, **Node 18+**, and (optionally) free API keys for live evidence retrieval.

### Backend

```bash
cd backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate
# Windows
.venv\Scripts\activate

pip install -r requirements.txt
cp .env.example .env      # then edit .env — see "API keys" below
python app.py
```

The API now runs at `http://localhost:5000`. A SQLite database is created automatically at
`backend/instance/credence.db` on first run — no database installation required.

> **First run downloads ML models** (XLM-R zero-shot ~1.1GB, CLIP ~600MB, Sentence-BERT ~470MB) from
> Hugging Face. This can take several minutes and needs a few GB of RAM. On a low-resource machine, set
> `LOAD_HEAVY_MODELS=FALSE` in `.env` to run instantly on the transparent linguistic-heuristics fallback
> instead — the whole pipeline (fusion engine, evidence retrieval, SHAP, auth, database) still works.

### Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` requests to the Flask backend
automatically (see `frontend/vite.config.js`), so you don't need to configure anything else for local dev.

---

## 2. API keys (optional, but recommended)

Live evidence retrieval needs two **free** keys. Without them, Credence AI still runs end-to-end — it
will transparently report "no live evidence retrieved" and calibrate the credibility score toward
uncertainty, which is itself part of the honest design of the system.

**⚠️ Without these keys, most real news will score in the 40-60% "Uncertain / Needs Verification" range,
even for accurate reporting.** This isn't a bug — it's the Confidence Calibration mechanism working as
designed: the system deliberately won't call something "credible" just because the language model
sounds confident, if there's zero external evidence backing it up. Add the keys below to see real
differentiated scores.

| Key | Where to get it | Free tier |
|---|---|---|
| `GNEWS_API_KEY` | https://gnews.io | 100 requests/day |
| `GOOGLE_FACT_CHECK_API_KEY` | https://developers.google.com/fact-check/tools/api | Generous free quota via Google Cloud Console |

Add both to `backend/.env`.

---

## 3. Installing Tesseract OCR (required for image/screenshot analysis)

The Python package `pytesseract` is only a *wrapper* — it calls a separate program called Tesseract that
must be installed on your operating system directly. Without it, image uploads will fail with a clear
"tesseract_not_installed" error.

**Windows:**
1. Download the installer from https://github.com/UB-Mannheim/tesseract/wiki
2. Run it, keep the default install location (`C:\Program Files\Tesseract-OCR`)
3. Add that folder to your PATH: Windows Search → "Environment Variables" → Edit the `Path` variable
   under "User variables" → New → paste `C:\Program Files\Tesseract-OCR`
4. Close and reopen your terminal, then restart `python app.py`

**macOS:**
```bash
brew install tesseract
```

**Linux (Debian/Ubuntu):**
```bash
sudo apt install tesseract-ocr
```

Text and URL analysis work fine without this — it's only needed for the "Upload image" tab.

---

## 3. Running in VS Code

1. Open the `credence-ai` folder in VS Code.
2. Install the **Python** and **ES7+ React/Redux/JS snippets** extensions (optional but helpful).
3. Open two integrated terminals (`` Ctrl+` `` / `` Cmd+` ``), one for `backend/`, one for `frontend/`,
   and follow the Quick Start commands above in each.
4. (Optional) Create a `.vscode/launch.json` to debug the Flask app directly, or just run `python app.py`
   in the terminal — both work.

---

## 4. Project structure

### Backend (`backend/`)

```
app.py                     Flask app — routes, wiring, JWT/db init
config.py                  Environment-driven configuration
models.py                  SQLAlchemy models: User, AnalysisHistory
auth.py                    /api/auth/register, /login, /me  (JWT + bcrypt)
history.py                 /api/history  — a signed-in user's past reports
modules/
  content_extraction.py    Text / URL / image → unified content + claim splitting
  language_detection.py    Language ID (100+ languages)
  text_analysis.py         XLM-R zero-shot credibility + linguistic heuristics
  image_analysis.py        CLIP image-text consistency scoring
  evidence_retrieval.py    GNews + Google Fact Check + Sentence-BERT ranking
  source_reliability.py    Curated trust-score database + heuristic fallback
  fusion_engine.py         CEFE — the core algorithm (see below)
  explainability.py        Real SHAP values computed over the fusion function
data/sources.json          Source reliability database (editable)
```

### Frontend (`frontend/`)

```
src/pages/       Home, Analyze, Results, About, Team, Research, Login, Register, Dashboard
src/components/  Navbar, Footer, ScrollReveal, EvidenceNetwork3D (Three.js hero), VerdictStamp
src/context/     AuthContext — JWT session state
src/api/client.js  All backend API calls
src/data/team.js   ⚠️ EDIT THIS — your real team names, guide, institution
```

---

## 5. API reference

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/analyze` | optional | Run the full pipeline on `text`, `url`, or an uploaded `image` |
| GET | `/api/stats` | none | Public aggregate counters for the homepage |
| GET | `/api/sources` | none | Sample of the source-reliability database |
| POST | `/api/auth/register` | none | Create an account |
| POST | `/api/auth/login` | none | Sign in, returns a JWT |
| GET | `/api/auth/me` | required | Current user |
| GET | `/api/history` | required | Your saved reports (paginated) |
| GET | `/api/history/<id>` | required | Full JSON of one past report |
| DELETE | `/api/history/<id>` | required | Delete a report |

Analyses made while signed in are automatically saved to your investigation log. Anonymous analyses
work identically but aren't persisted, so no visitor data is stored without an account.

---

## 6. Deployment

**Backend** — any Python host works (Render, Railway, Fly.io, a VPS with gunicorn):

```bash
gunicorn -w 2 -b 0.0.0.0:$PORT app:app
```
Set `DATABASE_URL` to a managed Postgres instance in production (SQLite is fine for a demo/defense, but
a single file won't survive most platforms' ephemeral filesystems). Set a real `JWT_SECRET_KEY`.

**Frontend** — any static host (Vercel, Netlify, Render static site):

```bash
npm run build
```
Deploy the generated `frontend/dist/` folder, and set `VITE_API_URL` (in a `.env` file or your host's
environment variables) to your deployed backend's URL before building.

---

## 7. Before your defense / paper submission

- [ ] Fill in `frontend/src/data/team.js` with real team, guide and institution details.
- [ ] Add your two free API keys so evidence retrieval is live during the demo.
- [ ] Run a batch of test claims from LIAR/FEVER/Fakeddit through `/api/analyze` and log the results —
      this is your evaluation section against a static weighted-average baseline.
- [ ] Read `/research` in the running app for the exact formulas to cite in your paper.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `pip install` fails on `torch` with "no matching distribution" | Version pin too strict for your Python version | Already fixed in `requirements.txt` (uses `>=` not `==`) — if it still happens, tell me the exact error |
| Analysis takes 5+ minutes on first try | Models downloading (~1.7GB, one-time) | Check the backend terminal for progress; or set `LOAD_HEAVY_MODELS=FALSE` in `.env` for instant results using the heuristics fallback |
| "unable to open database file" | Rare path issue | Delete `backend/instance/credence.db` and restart `python app.py` |
| Image upload: "tesseract_not_installed" | Tesseract OCR engine not installed on your OS | See section 3 above |
| URL analysis: "could not be reached or blocked automated access" | The site actively blocks scrapers (common for major outlets) | Paste the article text directly into the "Paste text" tab instead — this always works |
| Most real news scores 40-60% "Uncertain" | No API keys configured, so there's no external evidence to raise confidence | Add `GNEWS_API_KEY` and `GOOGLE_FACT_CHECK_API_KEY` (see section 2) |
| Frontend shows network errors | Backend isn't running | Make sure `python app.py` is running in a separate terminal on port 5000 |

