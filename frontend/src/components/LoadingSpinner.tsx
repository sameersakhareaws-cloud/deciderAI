export default function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-indigo-100 dark:border-indigo-900/30" />
        <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-t-indigo-500 animate-spin" />
      </div>
      <p className="mt-4 text-gray-500 dark:text-gray-400 text-sm animate-pulse">
        Thinking...
      </p>
    </div>
  );
}
