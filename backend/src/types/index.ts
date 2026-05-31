export interface AppConfig {
  openrouter: {
    apiKey: string;
    baseUrl: string;
    model: string;
    referer: string;
  };
  searxng: {
    url: string;
    format: string;
  };
  server: {
    port: number;
    frontendPort: number;
  };
}

export interface Question {
  id: string;
  text: string;
}

export interface Answer {
  questionId: string;
  question: string;
  answer: string;
}

export interface SearchResult {
  title: string;
  url: string;
  content: string;
}

export interface ComparisonRow {
  aspect: string;
  optionA: string;
  optionB: string;
}

export interface Verdict {
  winner: string;
  reasoning: string;
  comparison: ComparisonRow[];
}

export interface Session {
  id: string;
  query: string;
  options: string[];
  questions: Question[];
  answers: Answer[];
  searchResults: SearchResult[];
  verdict: Verdict | null;
  status: 'questions' | 'answering' | 'verdict' | 'complete';
  createdAt: string;
  updatedAt: string;
}

export interface CreateDecisionRequest {
  query: string;
}

export interface CreateDecisionResponse {
  sessionId: string;
  query: string;
  options: string[];
  questions: Question[];
}

export interface SubmitAnswersRequest {
  sessionId: string;
  answers: { questionId: string; question: string; answer: string }[];
}

export interface SubmitAnswersResponse {
  sessionId: string;
  status: string;
  message: string;
}

export interface VerdictResponse {
  sessionId: string;
  query: string;
  options: string[];
  verdict: Verdict;
  searchResults: SearchResult[];
}
