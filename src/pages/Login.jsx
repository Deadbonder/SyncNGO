import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { loginAsRole } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full">
        <h1 className="text-3xl font-bold text-center mb-2">SyncNGO</h1>
        <p className="text-gray-500 text-center mb-8">Smart Resource Allocation</p>
        <p className="text-center mb-4 font-medium">Select your role:</p>
        <div className="space-y-3">
          <button
            onClick={() => loginAsRole('field_worker')}
            className="w-full py-3 px-4 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
          >
            Field Worker
          </button>
          <button
            onClick={() => loginAsRole('volunteer')}
            className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Volunteer
          </button>
          <button
            onClick={() => loginAsRole('coordinator')}
            className="w-full py-3 px-4 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition"
          >
            Coordinator
          </button>
        </div>
      </div>
    </div>
  );
}
