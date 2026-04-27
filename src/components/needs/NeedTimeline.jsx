export default function NeedTimeline({ timeline }) {
  const stages = [
    { key: 'reportedAt', label: 'Reported' },
    { key: 'assignedAt', label: 'Assigned' },
    { key: 'enRouteAt', label: 'En Route' },
    { key: 'completedAt', label: 'Completed' },
  ];

  const getStageState = (stageKey) => {
    if (!timeline[stageKey]) return 'pending';
    const stageIndex = stages.findIndex(s => s.key === stageKey);
    const nextStage = stages[stageIndex + 1];
    if (nextStage && timeline[nextStage.key]) return 'completed';
    return 'active';
  };

  return (
    <div className="flex items-center gap-2 py-2">
      {stages.map((stage, i) => {
        const state = getStageState(stage.key);
        return (
          <div key={stage.key} className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs
              ${state === 'completed' ? 'bg-green-500 text-white' :
                state === 'active' ? 'bg-blue-500 text-white animate-pulse' :
                'bg-gray-200 text-gray-500'}`}>
              {state === 'completed' ? '✓' : i + 1}
            </div>
            <span className={`ml-1 text-xs ${state === 'pending' ? 'text-gray-400' : 'text-gray-600'}`}>
              {stage.label}
            </span>
            {i < stages.length - 1 && (
              <div className={`w-8 h-0.5 mx-1 ${state === 'completed' ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
