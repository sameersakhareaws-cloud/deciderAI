import fs from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import { AppConfig } from './types.js';

function findConfig(): string {
  const candidates = [
    path.resolve(process.cwd(), 'config.json'),
    path.resolve(process.cwd(), '..', 'config.json'),
    path.resolve(process.cwd(), '..', '..', 'config.json'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return path.resolve(process.cwd(), 'config.json');
}

const CONFIG_PATH = findConfig();

let currentConfig: AppConfig | null = null;
let watchers: ((config: AppConfig) => void)[] = [];

export function loadConfig(): AppConfig {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(raw) as AppConfig;
    currentConfig = config;
    console.log('[config] Loaded config.json');
    return config;
  } catch (err) {
    console.error('[config] Failed to load config.json:', err);
    throw err;
  }
}

export function getConfig(): AppConfig {
  if (!currentConfig) return loadConfig();
  return currentConfig;
}

export function onConfigChange(callback: (config: AppConfig) => void): void {
  watchers.push(callback);
}

export function watchConfig(): void {
  const watcher = chokidar.watch(CONFIG_PATH, {
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 100 },
  });
  watcher.on('change', () => {
    console.log('[config] config.json changed, reloading...');
    try {
      const newConfig = loadConfig();
      watchers.forEach((cb) => cb(newConfig));
      console.log('[config] Config reloaded successfully');
    } catch (err) {
      console.error('[config] Failed to reload config:', err);
    }
  });
  console.log(`[config] Watching ${CONFIG_PATH}`);
}

loadConfig();
