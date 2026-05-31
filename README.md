# DeciderAI

AI-powered decision-making app. Tell it what you're choosing between, answer smart follow-up questions, and get a clear verdict backed by web search.

## How It Works

1. **Ask** — Type your decision query (e.g. "iPhone 15 vs Samsung Galaxy S24")
2. **Answer** — DeciderAI asks 5-7 targeted follow-up questions based on web research
3. **Decide** — Get a personalized verdict with side-by-side comparison

## Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js + Express + TypeScript (tsx) |
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS + Inter font |
| Database | SQLite via better-sqlite3 (WAL mode) |
| LLM | OpenRouter API (`openrouter/owl-alpha`) |
| Search | SearXNG (Docker container) |
| Process | PM2 (manual) / Docker Compose |

---

## Quick Start (Docker — Recommended)

The fastest way to get everything running. No need to install Node.js or SearXNG separately.

### Prerequisites

- [Docker](https://docs.docker.com/engine/install/) (v20+)
- [Docker Compose](https://docs.docker.com/compose/install/) (v2+)
- An [OpenRouter API key](https://openrouter.ai/settings/keys) (free tier works)

### Step-by-Step

```bash
# 1. Clone the repo
git clone git@github.com:sameersakhareaws-cloud/deciderAI.git
cd deciderAI

# 2. Create your .env file
cp .env.example .env

# 3. Edit .env — add your OpenRouter API key
# (everything else has sensible defaults)
nano .env

# 4. Build and start both services
docker-compose up -d --build

# 5. Wait ~30 seconds for SearXNG to initialize, then open:
#    App:      http://localhost:3001
#    SearXNG:  http://localhost:8080
```

### Verifying It Works

```bash
# Check both containers are running
docker-compose ps

# Check app logs
docker-compose logs -f deciderai

# Check SearXNG logs
docker-compose logs -f searxng

# Test SearXNG is responding
curl -s "http://localhost:8080/search?q=test&format=json" | head -5
```

### Stopping / Restarting

```bash
docker-compose stop           # Stop both services
docker-compose start          # Start them again
docker-compose restart deciderai   # Restart just the app
docker-compose down           # Stop and remove containers
docker-compose down -v        # Stop and remove containers + volumes (wipes all data)
```

### Docker Services

| Service | Port | Description |
|---------|------|-------------|
| deciderai | 3001 | Main app (API + built frontend) |
| searxng | 8080 | Search engine |

Both share an internal Docker network (`app-net`). DeciderAI reaches SearXNG at `http://searxng:8080` — no host-port dependency.

---

## Manual Setup (Development / PM2)

Use this if you want to run without Docker, or for active development.

### Prerequisites

- Node.js 22+
- npm 10+
- SearXNG running somewhere accessible (see below)

### Installing SearXNG Separately

If you don't use Docker Compose, run SearXNG yourself:

```bash
docker run -d \
  --name searxng \
  -p 8080:8080 \
  -v searxng-config:/etc/searxng \
  -v searxng-cache:/var/cache/searxng \
  --restart unless-stopped \
  ghcr.io/searxng/searxng:latest
```

### Step-by-Step

```bash
# 1. Clone
git clone git@github.com:sameersakhareaws-cloud/deciderAI.git
cd deciderAI

# 2. Install backend dependencies
cd backend
npm install
cd ..

# 3. Install frontend dependencies
cd frontend
npm install
cd ..

# 4. Create config.json at project root
cat > config.json <<'EOF'
{
  "openrouter": {
    "apiKey": "YOUR_OPENROUTER_API_KEY",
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
EOF

# 5. Build the frontend
cd frontend
npx vite build
cd ..

# 6. Start the backend (development with hot-reload)
cd backend
npm run dev
```

The app is now running at `http://localhost:3001`. Express serves both the API and the built frontend.

### Production (PM2)

```bash
# Install PM2 globally if you haven't
npm install -g pm2

# Start with PM2
pm2 start ecosystem.config.js

# Useful PM2 commands
pm2 status                   # Check status
pm2 logs deciderai           # View logs
pm2 restart deciderai        # Restart
pm2 stop deciderai           # Stop
pm2 delete deciderai         # Remove from PM2
```

### Development Mode (Frontend Hot-Reload)

For frontend development with live reload, run the frontend separately:

```bash
# Terminal 1: Backend
cd backend && npm run dev    # port 3001

# Terminal 2: Frontend
cd frontend && npm run dev   # port 5173, proxies /api to 3001
```

Then open `http://localhost:5173`. The Vite dev server proxies API calls to the backend.

---

## Configuration

### config.json (Manual Setup)

Created at the project root. The config is **hot-reloaded** — changes take effect without restart.

```json
{
  "openrouter": {
    "apiKey": "sk-or-...",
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

### Environment Variables (Docker Setup)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENROUTER_API_KEY` | **Yes** | — | OpenRouter API key |
| `SEARXNG_SECRET` | No | auto-generated | SearXNG secret key |
| `SEARXNG_URL` | No | `http://searxng:8080` | SearXNG URL inside Docker network |

---

## API Reference

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/decision` | `{ query: string }` | Start new decision session, returns questions |
| POST | `/api/answer` | `{ sessionId, answers: [{questionId, question, answer}] }` | Submit answers, triggers verdict |
| GET | `/api/verdict/:sessionId` | — | Get final verdict |
| GET | `/api/session/:sessionId` | — | Get full session (query, answers, verdict) |
| GET | `/api/history` | — | List all past sessions |

### Example: Full Decision Flow

```bash
# Step 1: Create a decision
curl -X POST http://localhost:3001/api/decision \
  -H "Content-Type: application/json" \
  -d '{"query": "iPhone 15 vs Samsung Galaxy S24"}'

# Response: { "sessionId": "...", "options": ["iPhone 15","Samsung Galaxy S24"], "questions": [...] }

# Step 2: Submit answers (use sessionId from step 1)
curl -X POST http://localhost:3001/api/answer \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "YOUR_SESSION_ID",
    "answers": [
      {"questionId": "q1", "question": "...", "answer": "I care about camera quality"},
      {"questionId": "q2", "question": "...", "answer": "Budget is not a concern"}
    ]
  }'

# Step 3: Get verdict
curl http://localhost:3001/api/verdict/YOUR_SESSION_ID
```

---

## Decision Flow (How It Works Under the Hood)

1. **POST `/api/decision`** — User submits query → LLM extracts the two options (with regex fallback) → SearXNG runs 3 domain-specific searches → LLM generates 5-7 contextual follow-up questions → Session saved to SQLite
2. **POST `/api/answer`** — User submits answers → LLM generates verdict with personalized reasoning + side-by-side comparison table → Verdict saved to session
3. **GET `/api/verdict/:sessionId`** — Retrieve the completed verdict

---

## Database

SQLite at `data/deciderai.db`. Stores sessions with query, options, questions, answers, search results, verdict, and status. WAL mode enabled.

The database file is **not committed** — it's created automatically on first run. In Docker, it persists in the `deciderai-data` volume.

---

## Project Structure

```
deciderAI/
├── config.json              # Main config (manual setup only)
├── .env                     # Environment variables (Docker setup only)
├── .env.example             # Template for .env
├── docker-compose.yml       # Docker orchestration (SearXNG + DeciderAI)
├── Dockerfile               # DeciderAI container image
├── docker-entrypoint.sh     # Runtime config generation
├── ecosystem.config.js      # PM2 process config
├── build.sh                 # Frontend build script
├── start.sh                 # Startup script (manual)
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
│   │   │   └── database.ts  # SQLite persistence
│   │   └── types/
│   │       └── index.ts     # TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main app with view routing
│   │   ├── components/
│   │   │   ├── DecisionInput.tsx   # Google-style search input
│   │   │   ├── QuestionCard.tsx    # Follow-up questions + answers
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
└── data/
    └── deciderai.db         # SQLite database (auto-created)
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `docker-compose up` fails to build | Ensure Docker is running: `docker info` |
| SearXNG not responding | Wait 30s after startup, then check: `docker-compose logs searxng` |
| OpenRouter API errors | Verify your API key in `.env` or `config.json` |
| Port 3001 already in use | Change the port in `docker-compose.yml` and `config.json` |
| Port 8080 already in use | Change the SearXNG port mapping in `docker-compose.yml` |
| Frontend shows blank page | Ensure frontend was built: `cd frontend && npx vite build` |
| `better-sqlite3` build errors in Docker | The Dockerfile uses `node:22-alpine` which includes build tools |
| Config changes not reflected | Config is hot-reloaded — wait a few seconds. For Docker, restart the container. |

---

## Key Design Decisions

- **tsx** for production (no backend build step — runs TypeScript directly)
- **POST method** for SearXNG (required for JSON format response)
- **`process.cwd()`** for path resolution (tsx CJS doesn't set `__dirname` per-file)
- **LLM option extraction first** — regex fallback if LLM call fails
- **Domain-aware search** — detects decision domain (smartphones, laptops, career, etc.) and builds targeted search queries
- **3 SearXNG queries per decision** — merged and deduplicated (max 10 results)
- **LLM model**: `openrouter/owl-alpha`

---

## License

Private project by Sam.
