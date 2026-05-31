import type { CreateDecisionResponse, VerdictResponse, Session, Answer } from '../types';

const API_BASE = typeof import.meta !== 'undefined' && (import.meta as any).env?.PROD ? '' : '';

export async function createDecision(query: string): Promise<CreateDecisionResponse> {
  const res = await fetch(`${API_BASE}/api/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create decision');
  }
  return res.json();
}

export async function submitAnswers(
  sessionId: string,
  answers: Answer[]
): Promise<{ sessionId: string; status: string; message: string }> {
  const res = await fetch(`${API_BASE}/api/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, answers }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to submit answers');
  }
  return res.json();
}

export async function getVerdict(sessionId: string): Promise<VerdictResponse> {
  const res = await fetch(`${API_BASE}/api/verdict/${sessionId}`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to get verdict');
  }
  return res.json();
}

export async function getSession(sessionId: string): Promise<Session> {
  const res = await fetch(`${API_BASE}/api/session/${sessionId}`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Session not found');
  }
  return res.json();
}

export async function getHistory(): Promise<Session[]> {
  const res = await fetch(`${API_BASE}/api/history`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to get history');
  }
  return res.json();
}
