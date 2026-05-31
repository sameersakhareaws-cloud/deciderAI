import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { getConfig, watchConfig } from './config.js';
import decisionRoutes from './routes/decision.js';

const config = getConfig();
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', decisionRoutes);

// Serve frontend — find frontend/dist relative to cwd
const getFrontendDist = () => {
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, 'frontend', 'dist'),
    path.resolve(cwd, '..', 'frontend', 'dist'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0];
};

const frontendDist = getFrontendDist();
console.log(`[server] Frontend: ${frontendDist}`);

app.use(express.static(frontendDist));

app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(frontendDist, 'index.html'));
  }
});

app.listen(config.server.port, () => {
  console.log(`[server] DeciderAI running on port ${config.server.port}`);
});

watchConfig();

process.on('SIGTERM', () => { process.exit(0); });
process.on('SIGINT', () => { process.exit(0); });
