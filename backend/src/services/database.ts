import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { Session, Answer, CreateDecisionResponse, VerdictResponse, Verdict, SearchResult } from '../types.js';

// Find project root by looking for config.json
function findProjectRoot(): string {
  const candidates = [
    path.resolve(process.cwd(), '..'),  // when running from backend/
    process.cwd(),                       // when running from project root
    '/root/Desktop/Projects/deciderAI',
    '/root/projects/deciderAI',
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.resolve(c, 'config.json'))) return c;
  }
  return process.cwd();
}

const PROJECT_ROOT = findProjectRoot();
const DB_PATH = path.resolve(PROJECT_ROOT, 'data', 'deciderai.db');

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function initTables(): void {
  const database = getDb();
  database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      query TEXT NOT NULL,
      options TEXT NOT NULL,
      questions TEXT NOT NULL,
      answers TEXT NOT NULL DEFAULT '[]',
      search_results TEXT NOT NULL DEFAULT '[]',
      verdict TEXT,
      status TEXT NOT NULL DEFAULT 'questions',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
  console.log('[sqlite] Database initialized at', DB_PATH);
}

function rowToSession(row: any): Session {
  return {
    id: row.id,
    query: row.query,
    options: JSON.parse(row.options),
    questions: JSON.parse(row.questions),
    answers: JSON.parse(row.answers),
    searchResults: JSON.parse(row.search_results),
    verdict: row.verdict ? JSON.parse(row.verdict) : null,
    status: row.status as Session['status'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createDecision(query: string, options: string[], questions: { id: string; text: string }[], searchResults: SearchResult[]): Promise<CreateDecisionResponse> {
  const sessionId = uuidv4();
  const now = new Date().toISOString();

  const database = getDb();
  database.prepare(`
    INSERT INTO sessions (id, query, options, questions, answers, search_results, verdict, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, '[]', '[]', NULL, 'questions', ?, ?)
  `).run(sessionId, query, JSON.stringify(options), JSON.stringify(questions), now, now);

  database.prepare(`UPDATE sessions SET search_results = ? WHERE id = ?`)
    .run(JSON.stringify(searchResults), sessionId);

  console.log(`[sqlite] Created session ${sessionId}`);
  return { sessionId, query, options, questions };
}

export async function submitAnswers(sessionId: string, answers: Answer[]): Promise<{ sessionId: string; status: string; message: string }> {
  const database = getDb();
  const row = database.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as any;
  if (!row) throw new Error('Session not found');

  const now = new Date().toISOString();
  database.prepare(`UPDATE sessions SET answers = ?, status = 'verdict', updated_at = ? WHERE id = ?`)
    .run(JSON.stringify(answers), now, sessionId);

  console.log(`[sqlite] Session ${sessionId}: ${answers.length} answers submitted`);
  return { sessionId, status: 'complete', message: 'Answers saved' };
}

export function saveVerdict(sessionId: string, verdict: Verdict): void {
  const database = getDb();
  const now = new Date().toISOString();
  database.prepare(`UPDATE sessions SET verdict = ?, status = 'complete', updated_at = ? WHERE id = ?`)
    .run(JSON.stringify(verdict), now, sessionId);
  console.log(`[sqlite] Session ${sessionId}: Verdict saved → ${verdict.winner}`);
}

export function getVerdict(sessionId: string): VerdictResponse {
  const database = getDb();
  const row = database.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as any;
  if (!row) throw new Error('Session not found');
  if (!row.verdict) throw new Error('Verdict not yet generated');

  const session = rowToSession(row);
  return {
    sessionId: session.id,
    query: session.query,
    options: session.options,
    verdict: session.verdict,
    searchResults: session.searchResults,
  };
}

export function getSession(sessionId: string): Session {
  const database = getDb();
  const row = database.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as any;
  if (!row) throw new Error('Session not found');
  return rowToSession(row);
}

export function getHistory(): Session[] {
  const database = getDb();
  const rows = database.prepare('SELECT * FROM sessions ORDER BY created_at DESC').all() as any[];
  return rows.map(rowToSession);
}

export function getSessionForVerdict(sessionId: string): { query: string; options: string[]; answers: Answer[]; searchResults: SearchResult[] } | null {
  const database = getDb();
  const row = database.prepare('SELECT query, options, answers, search_results FROM sessions WHERE id = ?').get(sessionId) as any;
  if (!row) return null;
  return {
    query: row.query,
    options: JSON.parse(row.options),
    answers: JSON.parse(row.answers),
    searchResults: JSON.parse(row.search_results),
  };
}

// Initialize on import
getDb();
