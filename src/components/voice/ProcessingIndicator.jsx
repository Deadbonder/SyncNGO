export default function ProcessingIndicator({ stage }) {
  const stages = ['Transcribing', 'Translating', 'Analyzing'];
  const currentIndex = stages.indexOf(stage);

  return (
    <div className="flex items-center gap-2 p-4 bg-gray-100 rounded-lg">
      {stages.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs
            ${i <= currentIndex ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-500'}`}>
            {i < currentIndex ? '✓' : i + 1}
          </div>
          <span className={`ml-2 text-sm ${i <= currentIndex ? 'font-medium' : 'text-gray-400'}`}>
            {s}
          </span>
          {i < stages.length - 1 && <span className="mx-2 text-gray-300">→</span>}
        </div>
      ))}
    </div>
  );
}