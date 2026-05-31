import { useState, useCallback } from 'react';
import type { AppView, Session, CreateDecisionResponse, VerdictResponse } from './types';
import DecisionInput from './components/DecisionInput';
import QuestionCard from './components/QuestionCard';
import VerdictView from './components/VerdictView';
import HistorySidebar from './components/HistorySidebar';
import LoadingSpinner from './components/LoadingSpinner';
import { createDecision, submitAnswers, getVerdict, getHistory } from './services/api';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [questions, setQuestions] = useState<{ id: string; text: string }[]>([]);
  const [answers, setAnswers] = useState<{ questionId: string; question: string; answer: string }[]>([]);
  const [verdict, setVerdict] = useState<VerdictResponse | null>(null);
  const [history, setHistory] = useState<Session[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNewDecision = useCallback(async (input: string) => {
    setLoading(true);
    setError(null);
    setAnswers([]);
    setVerdict(null);

    try {
      const result: CreateDecisionResponse = await createDecision(input);
      setSessionId(result.sessionId);
      setOptions(result.options);
      setQuestions(result.questions);
      setView('questions');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmitAnswers = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError(null);

    try {
      await submitAnswers(sessionId, answers);
      const result = await getVerdict(sessionId);
      setVerdict(result);
      setView('verdict');
    } catch (err: any) {
      setError(err.message || 'Failed to generate verdict');
    } finally {
      setLoading(false);
    }
  }, [sessionId, answers]);

  const handleAnswerChange = useCallback((questionId: string, question: string, answer: string) => {
    setAnswers((prev) => {
      const existing = prev.findIndex((a) => a.questionId === questionId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { questionId, question, answer };
        return updated;
      }
      return [...prev, { questionId, question, answer }];
    });
  }, []);

  const handleLoadHistory = useCallback(async () => {
    try {
      const sessions = await getHistory();
      setHistory(sessions);
    } catch (err: any) {
      console.error('Failed to load history:', err);
    }
  }, []);

  const handleSelectSession = useCallback((session: Session) => {
    setSessionId(session.id);
    setOptions(session.options);
    setQuestions(session.questions);
    setAnswers(session.answers);
    if (session.verdict) {
      setVerdict({
        sessionId: session.id,
        query: session.query,
        options: session.options,
        verdict: session.verdict,
        searchResults: session.searchResults,
      });
      setView('verdict');
    } else {
      setView('questions');
    }
    setSidebarOpen(false);
  }, []);

  const handleGoHome = useCallback(() => {
    setView('home');
    setSessionId(null);
    setOptions([]);
    setQuestions([]);
    setAnswers([]);
    setVerdict(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 dark:bg-gray-950/80 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={handleGoHome} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="font-semibold text-lg">DeciderAI</span>
          </button>

          <button
            onClick={() => { handleLoadHistory(); setSidebarOpen(!sidebarOpen); }}
            className="btn-secondary text-sm"
          >
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            History
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-start px-4 py-8">
        {error && (
          <div className="w-full max-w-2xl mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm animate-fade-in">
            {error}
          </div>
        )}

        {loading && <LoadingSpinner />}

        {!loading && view === 'home' && (
          <div className="w-full max-w-2xl flex flex-col items-center pt-16 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold text-center mb-4 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Can't decide?
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-center mb-10 text-lg">
              Tell us what you're choosing between. We'll ask the right questions and give you a clear answer.
            </p>
            <DecisionInput onSubmit={handleNewDecision} />

            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
              <div className="card p-6 text-center">
                <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mx-auto mb-3">
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">1</span>
                </div>
                <h3 className="font-semibold mb-1">Ask</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Type what you're deciding between</p>
              </div>
              <div className="card p-6 text-center">
                <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-3">
                  <span className="text-purple-600 dark:text-purple-400 font-bold text-sm">2</span>
                </div>
                <h3 className="font-semibold mb-1">Answer</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">We'll ask smart follow-up questions</p>
              </div>
              <div className="card p-6 text-center">
                <div className="w-10 h-10 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center mx-auto mb-3">
                  <span className="text-pink-600 dark:text-pink-400 font-bold text-sm">3</span>
                </div>
                <h3 className="font-semibold mb-1">Decide</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Get a clear verdict with reasoning</p>
              </div>
            </div>
          </div>
        )}

        {!loading && view === 'questions' && (
          <div className="w-full max-w-2xl animate-fade-in">
            <div className="mb-8">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Deciding between:</p>
              <h2 className="text-2xl font-bold">{options.join(' vs ')}</h2>
            </div>
            <QuestionCard
              questions={questions}
              answers={answers}
              onAnswerChange={handleAnswerChange}
              onSubmit={handleSubmitAnswers}
            />
          </div>
        )}

        {!loading && view === 'verdict' && verdict && (
          <VerdictView verdict={verdict} onNewDecision={handleGoHome} />
        )}
      </main>

      {/* History Sidebar */}
      <HistorySidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        sessions={history}
        onSelect={handleSelectSession}
      />
    </div>
  );
}
