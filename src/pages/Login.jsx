import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { loginAsRole } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (role) => {
    await loginAsRole(role);
    navigate(`/${role === 'field_worker' ? 'field-worker' : role}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="bg-white/10 backdrop-blur-sm p-8 rounded-2xl shadow-2xl max-w-md w-full border border-white/20">
        <h1 className="text-4xl font-bold text-center mb-2 text-white">SyncNGO</h1>
        <p className="text-slate-300 text-center mb-8">Smart Resource Allocation</p>
        <p className="text-center mb-4 font-medium text-white">Select your role:</p>
        <div className="space-y-3">
          <button
            onClick={() => handleLogin('field_worker')}
            className="w-full py-4 px-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-500 transition-all duration-200 cursor-pointer shadow-lg hover:shadow-green-500/30"
          >
            Field Worker
          </button>
          <button
            onClick={() => handleLogin('volunteer')}
            className="w-full py-4 px-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-500 transition-all duration-200 cursor-pointer shadow-lg hover:shadow-blue-500/30"
          >
            Volunteer
          </button>
          <button
            onClick={() => handleLogin('coordinator')}
            className="w-full py-4 px-4 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-500 transition-all duration-200 cursor-pointer shadow-lg hover:shadow-purple-500/30"
          >
            Coordinator
          </button>
        </div>
      </div>
    </div>
  );
}
