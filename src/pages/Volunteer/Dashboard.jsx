import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTasks } from '../../hooks/useTasks';
import MapContainer from '../../components/map/MapContainer';
import NeedMarker from '../../components/map/NeedMarker';

export default function VolunteerDashboard() {
  const { user, logout } = useAuth();
  const { tasks, updateTaskStatus } = useTasks(user?.uid);
  const [availability, setAvailability] = useState('available');

  const toggleAvailability = () => {
    setAvailability(prev => prev === 'available' ? 'busy' : 'available');
  };

  const handleStatusUpdate = async (taskId, newStatus) => {
    await updateTaskStatus(taskId, newStatus);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-blue-600 p-4 text-white flex justify-between">
        <h1 className="text-xl font-bold">Volunteer Dashboard</h1>
        <div className="flex gap-2">
          <button
            onClick={toggleAvailability}
            className={`px-3 py-1 rounded text-sm ${availability === 'available' ? 'bg-green-500' : 'bg-gray-500'}`}
          >
            {availability === 'available' ? 'Available' : 'Busy'}
          </button>
          <button onClick={logout} className="text-sm hover:underline">Logout</button>
        </div>
      </div>

      {/* Map with assigned task */}
      <div className="h-64 bg-gray-200">
        <MapContainer>
          {tasks.filter(t => t.location).map(task => (
            <NeedMarker key={task.id} need={task} />
          ))}
        </MapContainer>
      </div>

      {/* Task list */}
      <div className="p-4">
        <h2 className="font-bold mb-2">My Tasks ({tasks.length})</h2>
        {tasks.map(task => (
          <div key={task.id} className="bg-white p-4 rounded shadow mb-3">
            <div className="flex justify-between">
              <span className="font-bold">{task.type?.toUpperCase()}</span>
              <span className={`text-sm ${task.status === 'completed' ? 'text-green-600' : 'text-blue-600'}`}>
                {task.status}
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-1">{task.description}</p>

            {task.status === 'assigned' && (
              <button
                onClick={() => handleStatusUpdate(task.id, 'en_route')}
                className="mt-2 px-4 py-2 bg-blue-600 text-white rounded text-sm"
              >
                Start → En Route
              </button>
            )}
            {task.status === 'en_route' && (
              <button
                onClick={() => handleStatusUpdate(task.id, 'in_progress')}
                className="mt-2 px-4 py-2 bg-yellow-600 text-white rounded text-sm"
              >
                Arrived → On Site
              </button>
            )}
            {task.status === 'in_progress' && (
              <button
                onClick={() => handleStatusUpdate(task.id, 'completed')}
                className="mt-2 px-4 py-2 bg-green-600 text-white rounded text-sm"
              >
                Mark Completed
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
