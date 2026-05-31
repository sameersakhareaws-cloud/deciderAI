import { useState } from 'react';

interface DecisionInputProps {
  onSubmit: (query: string) => void;
}

export default function DecisionInput({ onSubmit }: DecisionInputProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSubmit(value.trim());
    }
  };

  const examples = [
    'iPhone 15 vs Samsung Galaxy S24',
    'MacBook Pro or Dell XPS',
    'React vs Vue for my next project',
    'Move to Berlin or stay in Mumbai',
  ];

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl blur-sm opacity-20 group-hover:opacity-30 transition-opacity" />
          <div className="relative flex items-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg">
            <svg className="w-5 h-5 text-gray-400 ml-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="I want to decide between A and B..."
              className="flex-1 px-4 py-5 bg-transparent text-lg text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={!value.trim()}
              className="btn-primary mr-2 shrink-0"
            >
              Decide
            </button>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        <span className="text-xs text-gray-400 dark:text-gray-500 py-1">Try:</span>
        {examples.map((ex) => (
          <button
            key={ex}
            onClick={() => { setValue(ex); onSubmit(ex); }}
            className="text-xs px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
