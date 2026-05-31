# DeciderAI — Project Plan

## Overview
A web app that helps users decide between options (A vs B vs C...) using LLM + web search.
User types a decision query, app asks smart follow-up questions using OpenRouter + SearXNG,
user answers, then app delivers a verdict with side-by-side comparison.

## Tech Stack
- **Backend:** Node.js + Express (TypeScript)
- **Frontend:** React + Vite + TypeScript
- **Styling:** Tailwind CSS
- **Config:** JSON file with hot-reload (chokidar)
- **Search:** SearXNG (Docker, already running at `searxng-etju-searxng-1`)
- **LLM:** OpenRouter API (`openrouter/owl-alpha`), same model as Jarvis

## Architecture

```
deciderAI/
├── config.json          <-- Main config (API keys, model, SearXNG URL, port)
├── backend/
│   ├── src/
│   │   ├── server.ts        <-- Express entry point
│   │   ├── config.ts        <-- Config loader with hot-reload (chokidar)
│   │   ├── routes/
│   │   │   ├── decision.ts   <-- POST /api/decision (new session)
│   │   │   ├── answer.ts     <-- POST /api/answer (submit answers)
│   │   │   ├── verdict.ts    <-- GET /api/verdict/:sessionId
│   │   │   ├── history.ts    <-- GET /api/history (list sessions)
│   │   │   └── session.ts    <-- GET /api/session/:sessionId
│   │   ├── services/
│   │   │   ├── openrouter.ts <-- OpenRouter API client
│   │   │   ├── searxng.ts    <-- SearXNG search client
│   │   │   └── decision.ts   <-- Decision flow orchestrator
│   │   └── types/
│   │       └── index.ts      <-- TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx           <-- Main app with routing
│   │   ├── components/
│   │   │   ├── DecisionInput.tsx    <-- Google-style search input
│   │   │   ├── QuestionCard.tsx     <-- Follow-up question display
│   │   │   ├── AnswerForm.tsx       <-- Answer input for each question
│   │   │   ├── ComparisonTable.tsx  <-- Side-by-side A vs B
│   │   │   ├── Verdict.tsx          <-- Final verdict display
│   │   │   └── HistorySidebar.tsx   <-- Session history
│   │   ├── hooks/
│   │   │   └── useDecision.ts       <-- Decision state management
│   │   ├── services/
│   │   │   └── api.ts               <-- Backend API client
│   │   └── types/
│   │       └── index.ts
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.ts
│   └── index.html
├── docker-compose.yml     <-- For running the app in production
└── README.md
```

## Decision Flow (Step by Step)

### Step 1: User Input
- User types: "I want to decide between iPhone 15 and Samsung Galaxy S24"
- Frontend sends `POST /api/decision` with the query

### Step 2: Generate Follow-up Questions
- Backend sends query to OpenRouter: "Generate 5-7 relevant follow-up questions..."
- Simultaneously searches SearXNG for "iPhone 15 vs Samsung Galaxy S24"
- Combines both results, sends back to OpenRouter to refine questions
- Returns questions + creates a new session with a sessionId

### Step 3: User Answers Questions
- Frontend displays questions one by one (or all at once)
- User types answers
- Frontend sends `POST /api/answer` with sessionId + answers

### Step 4: Generate Verdict
- Backend takes original query + all answers + search results
- Sends everything to OpenRouter for final analysis
- Returns: verdict (A or B), reasoning, side-by-side comparison

### Step 5: Display Result
- Shows side-by-side comparison table
- Shows verdict with reasoning
- Saves to session history

### Step 6: History
- Each decision = new session with unique ID
- History sidebar shows past decisions
- Click to revisit any past decision

## Config File (`config.json`)
```json
{
  "openrouter": {
    "apiKey": "YOUR_API_KEY_HERE",
    "baseUrl": "https://openrouter.ai/api/v1",
    "model": "openrouter/owl-alpha",
    "referer": "https://deciderai.local"
  },
  "searxng": {
    "url": "http://searxng-etju-searxng-1:8080",
    "format": "json"
  },
  "server": {
    "port": 3001,
    "frontendPort": 5173
  }
}
```

Hot-reload: `chokidar` watches `config.json`, reloads config without restart.

## API Endpoints

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/decision` | `{ query: string }` | Start new decision session, get questions |
| POST | `/api/answer` | `{ sessionId, answers: [{question, answer}] }` | Submit answers |
| GET | `/api/verdict/:sessionId` | — | Get final verdict |
| GET | `/api/history` | — | List all sessions |
| GET | `/api/session/:sessionId` | — | Get full session (query, answers, verdict) |

## Session Data Structure
```typescript
interface Session {
  id: string;
  query: string;
  options: string[];           // Extracted options [A, B, C]
  questions: Question[];
  answers: Answer[];
  searchResults: SearchResult[];
  verdict: {
    winner: string;
    reasoning: string;
    comparison: {
      aspect: string;
      optionA: string;
      optionB: string;
    }[];
  } | null;
  createdAt: Date;
  updatedAt: Date;
}
```

## UI/UX Design Principles
- Google-style minimal landing page with centered search input
- Clean, modern, mobile-first
- Decision flow: Input → Loading → Questions → Answering → Verdict
- Smooth transitions between steps
- Collapsible history sidebar
- Comparison table with clear visual winner indication
- Dark mode support

## Development Steps
1. ✅ Create project scaffold (backend + frontend)
2. ⬜ Write config system with hot-reload
3. ⬜ Build backend: Express server with routes
4. ⬜ Build SearXNG search service
5. ⬜ Build OpenRouter service with proper prompts
6. ⬜ Build decision orchestration logic
7. ⬜ Build frontend: React + Vite + Tailwind
8. ⬜ Build all UI components
9. ⬜ Wire up frontend ↔ backend API
10. ⬜ Add session/history management
11. ⬜ End-to-end testing
12. ⬜ Deploy on VPS

## Deployment on VPS
- Backend runs on Node.js directly (pm2 for process management)
- Frontend built to static files, served by Express or Nginx
- Config file at project root, editable without restart (hot-reload)
- SearXNG already running in Docker
- No new Docker containers needed for the app itself

## Status: ✅ COMPLETE (2026-05-07)

All steps completed and deployed on VPS.

### Deployment
- **Backend**: `pm2 start ecosystem.config.js` (port 3001)
- **Frontend**: Built to `frontend/dist/`, served by Express static
- **Config**: `config.json` at project root, hot-reloaded on change via chokidar
- **SearXNG**: `http://172.18.0.3:8080` (Docker container)
- **OpenRouter**: API key configured in `config.json`
- **Memory usage**: ~67MB RSS under pm2

### Key Decisions
- **esbuild** instead of tsc for production builds (faster, handles .ts extensions)
- **tsx** for development (CJS mode, no extension resolution issues from same-dir imports)
- **POST method** for SearXNG (required for JSON format)
- **process.cwd()** for path resolution (tsx CJS doesn't set __dirname per-file)
- **chokidar** for config hot-reload without restart

### API Endpoints (verified working)
- `POST /api/decision` — Create session, get questions
- `POST /api/answer` — Submit answers
- `GET /api/verdict/:sessionId` — Get verdict
- `GET /api/session/:sessionId` — Get session details
- `GET /api/history` — List all sessions
