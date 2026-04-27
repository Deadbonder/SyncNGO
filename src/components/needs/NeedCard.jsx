export default function NeedCard({ need }) {
  const urgencyColors = {
    high: 'border-red-500 bg-red-50',
    medium: 'border-yellow-500 bg-yellow-50',
    low: 'border-green-500 bg-green-50',
  };

  return (
    <div className={`border-l-4 p-3 mb-2 rounded bg-white shadow ${urgencyColors[need.urgency]}`}>
      <div className="flex justify-between">
        <span className="font-bold">{need.type?.toUpperCase()}</span>
        {need.isSOS && <span className="text-red-600 font-bold">⚠️ SOS</span>}
        <span className={`text-xs px-2 py-1 rounded ${
          need.urgency === 'high' ? 'bg-red-200' :
          need.urgency === 'medium' ? 'bg-yellow-200' : 'bg-green-200'
        }`}>
          {need.urgency}
        </span>
      </div>
      <p className="text-sm text-gray-600 mt-1">{need.description}</p>
      <p className="text-xs text-gray-400 mt-1">
        {need.createdAt?.toLocaleString()}
      </p>
    </div>
  );
}
