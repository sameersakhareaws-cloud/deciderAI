import type { VerdictResponse, ComparisonRow } from '../types';

interface VerdictViewProps {
  verdict: VerdictResponse;
  onNewDecision: () => void;
}

export default function VerdictView({ verdict, onNewDecision }: VerdictViewProps) {
  const { options, verdict: verdictData, searchResults } = verdict;
  const [optionA, optionB] = options;
  const isAWinner = verdictData.winner.toLowerCase().includes(optionA.toLowerCase());

  return (
    <div className="w-full max-w-3xl animate-fade-in space-y-6">
      {/* Winner Banner */}
      <div className="relative overflow-hidden card p-8 text-center">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
        <div className="relative">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider font-medium">
            The winner is
          </p>
          <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-4">
            {verdictData.winner}
          </h2>
          <div className="flex items-center justify-center gap-4 text-sm">
            <span className={`px-4 py-1.5 rounded-full font-medium ${
              isAWinner
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
            }`}>
              {optionA}
            </span>
            <span className="text-gray-300 dark:text-gray-600">vs</span>
            <span className={`px-4 py-1.5 rounded-full font-medium ${
              !isAWinner
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
            }`}>
              {optionB}
            </span>
          </div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="card p-6">
        <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          Reasoning
        </h3>
        <div className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
          {verdictData.reasoning}
        </div>
      </div>

      {/* Side-by-side Comparison */}
      <div className="card overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Side-by-Side Comparison
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/50">
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-500 dark:text-gray-400 w-1/5">
                  Aspect
                </th>
                <th className={`text-left px-6 py-3 text-sm font-semibold w-2/5 ${
                  isAWinner ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {optionA} {isAWinner && '🏆'}
                </th>
                <th className={`text-left px-6 py-3 text-sm font-semibold w-2/5 ${
                  !isAWinner ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {optionB} {!isAWinner && '🏆'}
                </th>
              </tr>
            </thead>
            <tbody>
              {verdictData.comparison.map((row: ComparisonRow, i: number) => (
                <tr key={i} className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    {row.aspect}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                    {row.optionA}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                    {row.optionB}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Search Sources */}
      {searchResults && searchResults.length > 0 && (
        <div className="card p-6">
          <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Sources
          </h3>
          <div className="space-y-2">
            {searchResults.slice(0, 5).map((r, i) => (
              <a
                key={i}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
              >
                <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 group-hover:underline truncate">
                  {r.title}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
                  {r.url}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* New Decision */}
      <div className="text-center pt-4 pb-8">
        <button onClick={onNewDecision} className="btn-primary">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Decision
        </button>
      </div>
    </div>
  );
}
