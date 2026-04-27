import { useAuth } from '../../context/AuthContext';

export default function FieldWorkerDashboard() {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Field Worker Dashboard</h1>
          <button
            onClick={logout}
            className="py-2 px-4 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition"
          >
            Logout
          </button>
        </div>
      </header>
      <main>
        <div className="max-w-7xl mx-auto py-6 px-4">
          <p className="text-gray-600">Field Worker View</p>
        </div>
      </main>
    </div>
  );
}
