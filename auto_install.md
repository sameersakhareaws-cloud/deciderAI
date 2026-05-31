# AUTO_INSTALL.md — Complete Execution Prompt for AI Agents

> **Purpose:** This file contains a self-contained, step-by-step prompt that any AI agent (OpenClaw, Claude Code, Codex,Hermes, etc.) can read and execute from scratch — from a fresh system to a fully running DeciderAI instance.
>
> **Target outcome:** DeciderAI running at `http://localhost:3001` with SearXNG backing, accessible via browser.

---

## MASTER PROMPT (read this entire section and execute sequentially)

You are tasked with setting up and running the **DeciderAI** project from scratch. Follow every step in order. Do not skip any step. Do not assume anything is already installed. Verify each step before proceeding to the next.

---

### STEP 0: Pre-flight Checks

Before doing anything, establish the environment:

1. **Check the operating system and architecture:**
   ```bash
   uname -a
   cat /etc/os-release 2>/dev/null || sw_vers 2>/dev/null || echo "Unknown OS"
   ```

2. **Check if running as root or a regular user.** If as root, note that `sudo` may not be needed. If as a regular user, verify `sudo` access:
   ```bash
   whoami
   sudo -v 2>&1 || echo "No sudo access"
   ```

3. **Check available disk space** (need at least 2 GB free):
   ```bash
   df -h / 2>/dev/null || df -h .
   ```

4. **Check internet connectivity:**
   ```bash
   curl -s -o /dev/null -w "%{http_code}" https://github.com
   curl -s -o /dev/null -w "%{http_code}" https://registry.hub.docker.com
   ```

5. **Check available RAM** (need at least 2 GB, 4 GB recommended for Docker build):
   ```bash
   free -h 2>/dev/null || vm_stat 2>/dev/null || echo "Cannot determine RAM"
   ```

Record all findings before proceeding. If any critical requirement is missing (no internet, <2GB disk, <2GB RAM), STOP and report the blocker to the user.

---

### STEP 1: Install Docker (if not present)

Docker and Docker Compose are the **primary dependency** for this project. Everything runs through Docker.

1. **Check if Docker is already installed:**
   ```bash
   docker --version 2>&1
   docker compose version 2>&1
   ```

2. **If Docker is NOT installed**, install it:

   **On Ubuntu/Debian:**
   ```bash
   # Remove old versions if any
   sudo apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null

   # Install prerequisites
   sudo apt-get update
   sudo apt-get install -y ca-certificates curl gnupg lsb-release

   # Add Docker's official GPG key
   sudo install -m 0755 -d /etc/apt/keyrings
   curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
   sudo chmod a+r /etc/apt/keyrings/docker.gpg

   # Add repository
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

   # Install Docker
   sudo apt-get update
   sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

   # Add current user to docker group (so sudo isn't needed)
   sudo usermod -aG docker $USER
   echo "Docker installed. You may need to log out and back in for group changes to take effect."
   echo "For now, proceeding with sudo..."
   ```

   **On CentOS/RHEL/Fedora:**
   ```bash
   sudo yum remove -y docker docker-client docker-client-latest docker-common docker-latest docker-latest-logrotate docker-logrotate docker-engine 2>/dev/null
   sudo yum install -y yum-utils
   sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
   sudo yum install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   sudo systemctl start docker
   sudo systemctl enable docker
   sudo usermod -aG docker $USER
   ```

   **On macOS:**
   Install Docker Desktop from https://www.docker.com/products/docker-desktop/
   Or via Homebrew:
   ```bash
   brew install --cask docker
   echo "Docker Desktop installed. Please start Docker Desktop from Applications, then re-run this script."
   ```

3. **Verify Docker is running:**
   ```bash
   sudo docker info 2>&1 | head -5
   sudo docker compose version 2>&1
   ```
   If `docker info` fails with "permission denied", ensure the docker group was added and either relogin or use `sudo` for all subsequent docker commands.

4. **If Docker was just installed, start the service:**
   ```bash
   sudo systemctl start docker 2>/dev/null || sudo systemctl enable --now docker 2>/dev/null || true
   ```

---

### STEP 2: Get an OpenRouter API Key

The project requires an OpenRouter API key for LLM access.

1. **Check if there's already a key available.** Ask the user:
   - "Do you already have an OpenRouter API key? If yes, please provide it."
   - If no: "Go to https://openrouter.ai/settings/keys to create one (free tier is fine). Enter the key when ready."

2. **Validate the key format.** It should start with `sk-or-` and be a long string.

3. **Store the key securely** — it will be written into a `.env` file. Do NOT print it in full in any output — mask it (show only first 10 and last 4 characters).

---

### STEP 3: Clone the Repository

1. **Navigate to the target directory** (default: the user's home directory or Desktop):
   ```bash
   cd ~
   ```

2. **Clone the repo:**
   ```bash
   git clone https://github.com/sameersakhareaws-cloud/deciderAI.git
   ```
   - **If `git` is not installed**, install it first:
     - Ubuntu/Debian: `sudo apt-get install -y git`
     - CentOS/RHEL: `sudo yum install -y git`
     - macOS: `brew install git`
   - **If git clone fails** (e.g., private repo), try SSH:
     ```bash
     git clone git@github.com:sameersakhareaws-cloud/deciderAI.git
     ```
     If that fails, instruct the user to set up SSH keys or use a personal access token.

3. **Navigate into the project:**
   ```bash
   cd deciderAI
   ```

4. **Verify the file structure:**
   ```bash
   ls -la
   ```
   You should see: `docker-compose.yml`, `Dockerfile`, `docker-entrypoint.sh`, `.env.example`, `README.md`, `PLAN.md`, `backend/`, `frontend/`, `ecosystem.config.js`, `build.sh`, `start.sh`.

5. **If any critical file is missing**, re-clone or report the issue.

---

### STEP 4: Configure Environment Variables

1. **Copy the example env file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` and set the required variables:**

   Replace `<your-api-key-here>` with the actual OpenRouter API key from Step 2.

   The `.env` file should look like this (with real values):
   ```env
   <your-api-key-here>
   SEARXNG_SECRET=
   SEARXNG_URL=http://searxng:8080
   ```

   **IMPORTANT:**
   - `OPENROUTER_API_KEY` is **mandatory** — the app will not work without it.
   - `SEARXNG_SECRET` can be left empty — the `docker-compose.yml` auto-generates one.
   - `SEARXNG_URL` should stay as `http://searxng:8080` for Docker Compose.

3. **Verify the `.env` file is correctly populated:**
   ```bash
   grep -q "OPENROUTER_API_KEY=sk-or-" .env && echo "OK: API key is set" || echo "ERROR: OpenRouter API key is missing!"
   ```

---

### STEP 5: Build and Start with Docker Compose

This is the main step. It builds the DeciderAI Docker image and starts both SearXNG and DeciderAI containers.

1. **Build and start everything:**
   ```bash
   sudo docker compose up -d --build
   ```

2. **Monitor the initial output.** The build process takes 1-3 minutes depending on your system and network speed. The first layer downloads the `node:22-alpine` base image (~180MB).

3. **If the build fails:**
   - Check if there's a Dockerfile syntax error: `sudo docker compose build --no-cache`
   - Check if npm install fails: verify network connectivity
   - Check if vite build fails: check for TypeScript errors in the frontend

4. **Verify both containers are running:**
   ```bash
   sudo docker compose ps
   ```
   Expected output: Both `searxng` and `deciderai` should be in `running` and `healthy` (or `running` with no health check) state.

5. **If either container is not running, check logs:**
   ```bash
   sudo docker compose logs --tail=50 searxng
   sudo docker compose logs --tail=50 deciderai
   ```
   Common issues:
   - **Port already in use:** If port 8080 or 3001 is taken, change the port mapping in `docker-compose.yml`
   - **Permission denied on volumes:** Run with `sudo` or fix Docker permissions

---

### STEP 6: Verify SearXNG is Working

SearXNG needs ~30 seconds to initialize on first run.

1. **Wait 30 seconds after containers start:**
   ```bash
   sleep 30
   ```

2. **Test SearXNG search:**
   ```bash
   curl -s "http://localhost:8080/search?q=hello&format=json&language=auto" | python3 -c "
   import json,sys
   data=json.load(sys.stdin)
   results=data.get('results',[])
   print(f'SearXNG OK: {len(results)} results for \"hello\"')
   if results:
       print(f'First result: {results[0].get(\"title\",\"?\")}')
   " 2>&1 || echo "SearXNG not responding yet"
   ```

3. **If SearXNG returns 0 results or errors:**
   - Check logs: `sudo docker compose logs searxng | tail -30`
   - Check if it's still initializing: `sudo docker compose logs searxng | grep -i "ready\|listening\|start"`
   - Wait another 30 seconds and retry

---

### STEP 7: Verify DeciderAI is Working

1. **Test the main page loads:**
   ```bash
   curl -s -o /dev/null -w "%{http_code}" http://localhost:3001
   ```
   Expected: `200`

2. **Test the API endpoint:**
   ```bash
   curl -s -X POST http://localhost:3001/api/decision \
     -H "Content-Type: application/json" \
     -d '{"query": "water vs juice"}' 2>&1
   ```
   Expected: JSON response with `sessionId`, `options`, and `questions` fields.

3. **If the API returns an error:**
   - Check logs: `sudo docker compose logs deciderai | tail -50`
   - Common error — `OpenRouter API error: 401` means the API key is wrong
   - Common error — `OpenRouter API error: 429` means rate limited (free tier: 20 req/min)

4. **Full end-to-end test (optional but recommended):**
   ```bash
   # Create a decision
   RESPONSE=$(curl -s -X POST http://localhost:3001/api/decision \
     -H "Content-Type: application/json" \
     -d '{"query": "iPhone 15 vs Samsung Galaxy S24"}')

   echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"

   # Extract sessionId
   SESSION_ID=$(echo "$RESPONSE" | python3 -c "import json,sys; print(json.load(sys.stdin).get('sessionId',''))" 2>/dev/null)
   echo "Session ID: $SESSION_ID"

   # Get question IDs and text
   if [ -n "$SESSION_ID" ]; then
     echo "Questions generated successfully — DeciderAI is fully operational."
   fi
   ```

---

### STEP 8: Make it Accessible

1. **For local access:** Open `http://localhost:3001` in a browser.

2. **For network access (VPS/cloud server):**
   - Ensure the firewall allows port 3001:
     ```bash
     # UFW (Ubuntu)
     sudo ufw allow 3001/tcp
     # firewalld (CentOS/RHEL)
     sudo firewall-cmd --add-port=3001/tcp --permanent && sudo firewall-cmd --reload
     # iptables
     sudo iptables -A INPUT -p tcp --dport 3001 -j ACCEPT
     ```
   - Open `http://<server-ip>:3001` in a browser

3. **For production (domain + SSL):**
   - Point a DNS A record to the server
   - Use Nginx as a reverse proxy:
     ```nginx
     server {
         listen 80;
         server_name your-domain.com;
         location / {
             proxy_pass http://127.0.0.1:3001;
             proxy_set_header Host $host;
             proxy_set_header X-Real-IP $remote_addr;
         }
     }
     ```
   - Add SSL via Let's Encrypt (certbot)

---

### STEP 9: Post-Installation Summary

After successful completion, report the following to the user:

```
✅ DeciderAI Installation Complete!

📍 Access Points:
   - App:      http://localhost:3001
   - SearXNG:  http://localhost:8080

📦 Containers:
   - searxng    (ghcr.io/searxng/searxng:latest)
   - deciderai  (custom build from repo)

💾 Data:
   - DeciderAI SQLite DB: Docker volume "deciderai-data"
   - SearXNG config:      Docker volume "searxng-config"
   - SearXNG cache:       Docker volume "searxng-cache"

🔧 Common Commands:
   - View logs:     docker compose logs -f deciderai
   - Restart app:   docker compose restart deciderai
   - Stop all:      docker compose down
   - Full reset:    docker compose down -v

📝 Notes:
   - .env file is in: ~/deciderAI/.env
   - Config is auto-generated from .env — edit .env and restart to change settings
   - The app proxies `/api` requests to the backend (same port 3001)
```

---

## ALTERNATIVE: Manual Setup (No Docker)

If the user prefers NOT to use Docker, follow this path instead.

### Prerequisites Checklist
- [ ] Node.js 22+ (`node --version`)
- [ ] npm 10+ (`npm --version`)
- [ ] git (`git --version`)
- [ ] SearXNG running somewhere (can be a separate Docker container — see Step 1 alternative)

### Manual Install Steps

1. **Install Node.js 22** (if not present):
   ```bash
   # Check current version
   node --version 2>&1

   # Ubuntu/Debian — via NodeSource
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Or via nvm (cross-platform)
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
   source ~/.bashrc
   nvm install 22
   nvm use 22
   ```

2. **Clone the repo:**
   ```bash
   git clone https://github.com/sameersakhareaws-cloud/deciderAI.git
   cd deciderAI
   ```

3. **Install SearXNG (if not already running):**
   ```bash
   sudo docker run -d \
     --name searxng \
     -p 8080:8080 \
     -v searxng-config:/etc/searxng \
     -v searxng-cache:/var/cache/searxng \
     --restart unless-stopped \
     ghcr.io/searxng/searxng:latest
   ```
   Verify: `curl -s "http://localhost:8080/search?q=test&format=json" | head -5`

4. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   cd ..
   ```

5. **Install frontend dependencies and build:**
   ```bash
   cd frontend
   npm install
   npx vite build
   cd ..
   ```

6. **Create config.json:**
   ```bash
   cat > config.json <<EOF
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
   ```

7. **Start the development server:**
   ```bash
   cd backend
   npm run dev
   ```
   App is now at `http://localhost:3001`.

8. **Or start with PM2 for production:**
   ```bash
   npm install -g pm2
   pm2 start ecosystem.config.js
   pm2 status
   pm2 logs deciderai
   ```

---

## TROUBLESHOOTING REFERENCE

| Symptom | Cause | Fix |
|---------|-------|-----|
| `docker: command not found` | Docker not installed | Run Step 1 |
| `permission denied` on docker | User not in docker group | `sudo usermod -aG docker $USER` then relogin, or use `sudo` |
| Port 8080 already in use | Another service using the port | Change `8080:8080` to `8081:8080` in docker-compose.yml |
| Port 3001 already in use | Another service using the port | Change `3001:3001` to `3002:3001` in docker-compose.yml |
| OpenRouter 401 error | Wrong API key | Update OPENROUTER_API_KEY in .env, restart: `docker compose restart deciderai` |
| OpenRouter 429 error | Rate limited (free tier: 20 req/min) | Wait and retry. Consider upgrading plan. |
| SearXNG returns 0 results | Still initializing first-run caches | Wait 60s after first start, then retry |
| Frontend shows blank page | Frontend not built | Run: `cd frontend && npx vite build`, then rebuild Docker image |
| npm install fails | Network or registry issue | Check internet, try `npm config set registry https://registry.npmjs.org/` |
| `better-sqlite3` compilation errors | Missing build tools in Alpine | The Dockerfile handles this — rebuild: `docker compose build --no-cache` |
| Container keeps restarting | Crash on startup | Check logs: `docker compose logs deciderai` — usually a config or dependency error |
| `git clone` fails (HTTPS) | Network or repo is private | Try SSH: `git clone git@github.com:sameersakhareaws-cloud/deciderAI.git` |
| `git clone` fails (SSH) | No SSH key configured | Generate one: `ssh-keygen -t ed25519 -C "your_email"` and add to GitHub |

---

## AGENT EXECUTION CHECKLIST

Use this checklist to track progress. Mark each item as you complete it:

- [ ] **Step 0:** Pre-flight checks completed (OS, disk, RAM, internet)
- [ ] **Step 1:** Docker and Docker Compose installed and running
- [ ] **Step 2:** OpenRouter API key obtained and validated
- [ ] **Step 3:** Repository cloned successfully, file structure verified
- [ ] **Step 4:** `.env` file created and populated with real values
- [ ] **Step 5:** `docker compose up -d --build` completed, both containers running
- [ ] **Step 6:** SearXNG responding to search queries (curl test passed)
- [ ] **Step 7:** DeciderAPI API returning valid JSON (curl POST /api/decision passed)
- [ ] **Step 8:** Application accessible at `http://localhost:3001`
- [ ] **Step 9:** Post-installation summary reported to user

**If ANY step fails, STOP, diagnose using the troubleshooting reference, fix the issue, retry the failed step, then continue. Do NOT skip past a failed step.**

---

## FILES IN THIS REPOSITORY

```
deciderAI/
├── .env.example             # Environment variable template
├── .gitignore               # Git ignore rules
├── PLAN.md                  # Original project plan and status
├── README.md                # Human-readable documentation
├── auto_install.md          # This file — AI agent execution prompt
├── docker-compose.yml       # Docker Compose orchestration
├── Dockerfile               # DeciderAI container image definition
├── docker-entrypoint.sh     # Runtime config.json generation script
├── ecosystem.config.js      # PM2 process configuration
├── build.sh                 # Frontend build script (manual setup)
├── start.sh                 # Backend startup script (manual setup)
├── backend/
│   ├── package.json         # Backend dependencies
│   ├── tsconfig.json        # TypeScript configuration
│   └── src/
│       ├── server.ts        # Express entry point
│       ├── config.ts        # Config loader with hot-reload (chokidar)
│       ├── routes/
│       │   └── decision.ts  # API route handlers
│       ├── services/
│       │   ├── decision.ts  # Decision flow orchestrator
│       │   ├── openrouter.ts # OpenRouter LLM client
│       │   ├── searxng.ts   # SearXNG search client
│       │   └── database.ts  # SQLite persistence layer
│       └── types/
│           └── index.ts     # TypeScript type definitions
├── frontend/
│   ├── package.json          # Frontend dependencies
│   ├── index.html             # HTML entry point
│   ├── vite.config.ts         # Vite build configuration
│   ├── tailwind.config.js     # Tailwind CSS configuration
│   ├── postcss.config.js      # PostCSS configuration
│   ├── tsconfig.json          # Frontend TypeScript config
│   ├── public/
│   │   └── favicon.svg        # App favicon
│   └── src/
│       ├── main.tsx           # React entry point
│       ├── App.tsx            # Main app component (view routing)
│       ├── index.css           # Global styles + Tailwind
│       ├── vite-env.d.ts       # Vite type declarations
│       ├── components/
│       │   ├── DecisionInput.tsx   # Search input component
│       │   ├── QuestionCard.tsx    # Follow-up question display
│       │   ├── VerdictView.tsx     # Verdict + comparison table
│       │   ├── HistorySidebar.tsx  # Session history sidebar
│       │   └── LoadingSpinner.tsx  # Loading animation
│       ├── services/
│       │   └── api.ts              # Backend API client
│       └── types/
│           └── index.ts           # Frontend type definitions
└── data/
    └── deciderai.db         # SQLite database (auto-created on first run)
```
