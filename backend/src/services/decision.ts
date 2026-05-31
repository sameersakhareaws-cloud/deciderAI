import { Session, Answer, CreateDecisionResponse, VerdictResponse, VerdictResult } from '../types.js';
import { searchForDecisionTopic } from './searxng.js';
import { generateQuestions, generateVerdict, extractOptionsWithLLM } from './openrouter.js';
import * as db from './database.js';

function extractOptionsRegex(query: string): string[] {
  const q = query.trim();
  const patterns = [
    /should\s+i\s+(?:have|choose|pick|go\s+with)?\s*(.+?)\s+(?:vs\.?|or|versus)\s+(.+?)(?:\s*$|[,.?!])/i,
    /decide\s+between\s+(.+?)\s+and\s+(.+?)(?:\s|$|[,.?!])/i,
    /between\s+(.+?)\s+and\s+(.+?)(?:\s|$|[,.?!])/i,
    /(.+?)\s+vs\.?\s+(.+?)(?:\s|$|[,.?!])/i,
    /(.+?)\s+versus\s+(.+?)(?:\s|$|[,.?!])/i,
    /(.+?)\s+or\s+(.+?)(?:\s|$|[,.?!])/i,
  ];
  for (const pattern of patterns) {
    const match = q.match(pattern);
    if (match) return [match[1].trim(), match[2].trim()];
  }
  const parts = q.split(/\s+(?:vs\.?|or|versus|and)\s+/i).filter((p) => p.length > 1);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p.replace(/[,.?!]+$/, '').trim());
  return ['Option A', 'Option B'];
}

export async function createDecision(query: string): Promise<CreateDecisionResponse> {
  // Step 1: Extract options using LLM (with regex fallback)
  let options: string[];
  let domain: string;

  try {
    const extracted = await extractOptionsWithLLM(query);
    options = extracted.options;
    domain = extracted.domain;
  } catch (err) {
    console.log('[decision] LLM extraction failed, falling back to regex');
    options = extractOptionsRegex(query);
    domain = quickDomainDetect(query, options);
  }

  console.log(`[decision] "${query}" → ${options.join(' vs ')} (domain: ${domain})`);

  // Step 2: Search with domain-specific queries
  const searchResults = await searchForDecisionTopic(options, domain);
  console.log(`[decision] Found ${searchResults.length} search results`);

  // Step 3: Generate contextual questions
  const questions = await generateQuestions(query, options, searchResults);

  // Save to SQLite
  const result = await db.createDecision(query, options, questions, searchResults);
  return result;
}

function quickDomainDetect(query: string, options: string[]): string {
  const q = (query + ' ' + options.join(' ')).toLowerCase();
  if (/\b(phone|iphone|samsung|pixel|android|ios)\b/.test(q)) return 'smartphones';
  if (/\b(laptop|macbook|dell|thinkpad|computer|pc)\b/.test(q)) return 'laptops';
  if (/\b(car|tesla|toyota|honda|bmw|vehicle)\b/.test(q)) return 'cars';
  if (/\b(house|apartment|rent|buy|mortgage|home)\b/.test(q)) return 'housing';
  if (/\b(job|career|salary|company|work|office)\b/.test(q)) return 'career';
  if (/\b(college|university|degree|mba|school)\b/.test(q)) return 'education';
  if (/\b(water|juice|coffee|tea|drink|beverage|food|meal|diet)\b/.test(q)) return 'food and drink';
  if (/\b(react|vue|angular|framework|library|programming|coding)\b/.test(q)) return 'software development';
  if (/\b(move|relocate|city|country|travel|trip)\b/.test(q)) return 'travel and relocation';
  if (/\b(doctor|medicine|health|hospital|treatment|therapy)\b/.test(q)) return 'healthcare';
  if (/\b(invest|stock|crypto|bitcoin|money|finance|savings)\b/.test(q)) return 'finance';
  if (/\b(freelancer|agency|hire|contractor|employee)\b/.test(q)) return 'hiring';
  if (/\b(dog|cat|pet|animal)\b/.test(q)) return 'pets';
  if (/\b(gym|exercise|fitness|workout|sport)\b/.test(q)) return 'fitness';
  return 'general';
}

export async function submitAnswers(
  sessionId: string,
  answers: Answer[]
): Promise<{ sessionId: string; status: string; message: string }> {
  const result = await db.submitAnswers(sessionId, answers);

  const sessionData = db.getSessionForVerdict(sessionId);
  if (!sessionData) throw new Error('Session not found');

  console.log(`[decision] Generating verdict for session ${sessionId}`);

  const verdict: VerdictResult = await generateVerdict(
    sessionData.query,
    sessionData.options,
    sessionData.answers,
    sessionData.searchResults
  );

  db.saveVerdict(sessionId, verdict);

  return { sessionId, status: 'complete', message: 'Verdict generated successfully' };
}

export function getVerdict(sessionId: string): VerdictResponse {
  return db.getVerdict(sessionId);
}

export function getSession(sessionId: string): Session {
  return db.getSession(sessionId);
}

export function getHistory(): Session[] {
  return db.getHistory();
}
