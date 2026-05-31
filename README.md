# DeciderAI

AI-powered decision-making app. Tell it what you're choosing between, answer smart follow-up questions, and get a clear verdict backed by web search.

## How It Works

1. **Ask** — Type your decision query (e.g. "iPhone 15 vs Samsung Galaxy S24")
2. **Answer** — DeciderAI asks 5-7 targeted follow-up questions based on web research
3. **Decide** — Get a personalized verdict with side-by-side comparison

## Architecture

```
deciderAI/
├── config.json              # Main config (API keys, model, port) — hot-reloaded
├── backend/
│   ├── src/
│   │   ├── server.ts        # Express entry point
│   │   ├── config.ts        # Config loader with chokidar hot-reload
│   │   ├── routes/
│   │   │   └── decision.ts  # API route handlers
│   │   ├── services/
│   │   │   ├── decision.ts  # Decision flow orchestrator
│   │   │   ├── openrouter.ts # OpenRouter API client
│   │   │   ├── searxng.ts   # SearXNG search client
│   │   │   └── database.ts  # SQLite (better-sqlite3) persistence
│   │   └── types/
│   │       └── index.ts     # TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main app with view routing
│   │   ├── components/
│   │   │   ├── DecisionInput.tsx   # Google-style search input
│   │   │   ├── QuestionCard.tsx    # Follow-up question display + answers
│   │   │   ├── VerdictView.tsx     # Final verdict + comparison table
│   │   │   ├── HistorySidebar.tsx  # Past decision sessions
│   │   │   └── LoadingSpinner.tsx  # Loading animation
│   │   ├── services/
│   │   │   └── api.ts       # Backend API client
│   │   └── types/
│   │       └── index.ts
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── index.html
├── ecosystem.config.js      # PM2 process config
├── build.sh                 # Frontend build script
└── start.sh                 # Startup script
```

## Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js + Express + TypeScript (tsx) |
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS + Inter font |
| Database | SQLite via better-sqlite3 (WAL mode) |
| LLM | OpenRouter API (`openrouter/owl-alpha`) |
| Search | SearXNG (Docker container) |
| Process | PM2 |

## Decision Flow

1. **POST `/api/decision`** — User submits query → Options extracted (LLM + regex fallback) → SearXNG searches domain-specific queries → LLM generates contextual follow-up questions → Session saved to SQLite
2. **POST `/api/answer`** — User submits answers → LLM generates verdict with personalized reasoning + comparison table → Verdict saved to session
3. **GET `/api/verdict/:sessionId`** — Retrieve verdict
4. **GET `/api/history`** — List all past sessions
5. **GET `/api/session/:sessionId`** — Get full session details

## Running

### Option A: Docker (Recommended)

The easiest way to run DeciderAI. Includes SearXNG — no separate setup needed.

**Prerequisites:** Docker + Docker Compose

```bash
# 1. Clone
git clone git@github.com:sameersakhareaws-cloud/deciderAI.git
cd deciderAI

# 2. Create .env file
cp .env.example .env
# Edit .env and add your OpenRouter API key

# 3. Start everything
docker-compose up -d

# 4. App is running at http://localhost:3001
#    SearXNG is at http://localhost:8080
```

**Docker services:**

| Service | Port | Description |
|---------|------|-------------|
| deciderai | 3001 | Main app (API + frontend) |
| searxng | 8080 | Search engine |

Both share an internal Docker network (`app-net`) so DeciderAI reaches SearXNG at `http://searxng:8080`.

**Common Docker commands:**
```bash
docker-compose logs -f deciderai    # View app logs
docker-compose logs -f searxng     # View SearXNG logs
docker-compose restart deciderai   # Restart app
docker-compose down                # Stop everything
docker-compose down -v             # Stop and remove volumes (wipes data)
```

### Option B: Manual (Development / PM2)

**Prerequisites:** Node.js 22+, SearXNG running separately

```bash
# Clone
git clone git@github.com:sameersakhareaws-cloud/deciderAI.git
cd deciderAI

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

**Configuration** — Create a `config.json` at the project root:

```json
{
  "openrouter": {
    "apiKey": "***",
    "baseUrl": "https://openrouter.ai/api/v1",
    "model": "openrouter/owl-alpha",
    "referer": "http://localhost:3001"
  },
  "searxng": {
    "url": "http://localhost:8080",
    "format": "json"
  },
  "server": {
    "port": 3001
  }
}
```

The config is **hot-reloaded** — no restart needed when you change it.

```bash
# Development (hot-reload)
cd backend && npm run dev      # tsx watch src/server.ts (port 3001)
cd frontend && npm run dev     # Vite dev server (port 5173, proxy to 3001)

# Production (PM2)
pm2 start ecosystem.config.js

# Build frontend only
./build.sh                     # npx vite build → frontend/dist/
```

Production: Express serves both the API and the built frontend static files on port 3001.

## Database

SQLite at `data/deciderai.db`. Sessions table stores query, options, questions, answers, search results, verdict, and status. WAL mode enabled.

The database file is not committed to the repo — it's created automatically on first run.

## Key Design Decisions

- **tsx** for production (no backend build step needed — runs TypeScript directly)
- **esbuild-compatible** backend (handles `.ts` extensions in imports)
- **POST method** for SearXNG (required for JSON format response)
- **`process.cwd()`** for path resolution (tsx CJS doesn't set `__dirname` per-file)
- **LLM option extraction first** — regex fallback if LLM call fails
- **Domain-aware search** — detects decision domain (smartphones, laptops, career, etc.) and builds targeted search queries
- **3 SearXNG queries per decision** — merged and deduplicated (max 10 results)
- **LLM model**: `openrouter/owl-alpha` (same model as Jarvis/OpenClaw)

## License

Private project by Sam.
