import { useState } from 'react';

interface Question {
  id: string;
  text: string;
}

interface Answer {
  questionId: string;
  question: string;
  answer: string;
}

interface QuestionCardProps {
  questions: Question[];
  answers: Answer[];
  onAnswerChange: (questionId: string, question: string, answer: string) => void;
  onSubmit: () => void;
}

export default function QuestionCard({ questions, answers, onAnswerChange, onSubmit }: QuestionCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const allAnswered = questions.every((q) =>
    answers.find((a) => a.questionId === q.id)?.answer?.trim()
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else if (allAnswered) {
        onSubmit();
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 rounded-full"
            style={{ width: `${((answers.filter((a) => a.answer.trim()).length) / questions.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
          {answers.filter((a) => a.answer.trim()).length}/{questions.length}
        </span>
      </div>

      {/* Question list */}
      <div className="space-y-3">
        {questions.map((q, i) => {
          const answer = answers.find((a) => a.questionId === q.id);
          const isAnswered = answer?.answer?.trim();
          const isCurrent = i === currentIndex;

          return (
            <div
              key={q.id}
              className={`card p-5 cursor-pointer transition-all duration-300 animate-slide-up ${
                isCurrent
                  ? 'ring-2 ring-indigo-500 border-indigo-300 dark:border-indigo-700'
                  : isAnswered
                  ? 'opacity-60 hover:opacity-80'
                  : 'opacity-40 hover:opacity-70'
              }`}
              style={{ animationDelay: `${i * 80}ms` }}
              onClick={() => setCurrentIndex(i)}
            >
              <div className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-0.5 ${
                  isAnswered
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                    : isCurrent
                    ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                }`}>
                  {isAnswered ? '✓' : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-800 dark:text-gray-200 font-medium mb-3">{q.text}</p>
                  {(isCurrent || isAnswered) && (
                    <textarea
                      value={answer?.answer || ''}
                      onChange={(e) => onAnswerChange(q.id, q.text, e.target.value)}
                      onFocus={() => setCurrentIndex(i)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type your answer..."
                      rows={2}
                      className="input-field text-sm resize-none"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit */}
      <div className="pt-4">
        <button
          onClick={onSubmit}
          disabled={!allAnswered}
          className="btn-primary w-full"
        >
          Get My Verdict
          <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>
        {!allAnswered && (
          <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">
            Answer all questions to get your verdict
          </p>
        )}
      </div>
    </div>
  );
}
