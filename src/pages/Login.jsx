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
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 opacity-10" style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                          linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
        backgroundSize: '60px 60px'
      }} />

      {/* Gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />

      {/* Login card */}
      <div className="relative z-10 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-10 max-w-md w-full shadow-2xl shadow-black/50">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="font-mono text-4xl font-bold text-white tracking-tight">SyncNGO</h1>
          <p className="text-slate-500 font-mono text-sm mt-2">Smart Resource Allocation</p>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-8">
          <div className="flex-1 h-px bg-slate-800" />
          <span className="text-xs font-mono text-slate-600 uppercase">Select Role</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Role buttons */}
        <div className="space-y-4">
          <button
            onClick={() => handleLogin('field_worker')}
            className="w-full py-4 px-6 bg-slate-800/60 border border-emerald-500/30 text-emerald-400 rounded-xl font-mono font-medium hover:bg-emerald-600/20 hover:border-emerald-500/50 transition-all duration-200 cursor-pointer group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-600/20 flex items-center justify-center group-hover:bg-emerald-600/30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
            </div>
            <span className="text-left flex-1">Field Worker</span>
            <svg className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <button
            onClick={() => handleLogin('volunteer')}
            className="w-full py-4 px-6 bg-slate-800/60 border border-blue-500/30 text-blue-400 rounded-xl font-mono font-medium hover:bg-blue-600/20 hover:border-blue-500/50 transition-all duration-200 cursor-pointer group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center group-hover:bg-blue-600/30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <span className="text-left flex-1">Volunteer</span>
            <svg className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <button
            onClick={() => handleLogin('coordinator')}
            className="w-full py-4 px-6 bg-slate-800/60 border border-purple-500/30 text-purple-400 rounded-xl font-mono font-medium hover:bg-purple-600/20 hover:border-purple-500/50 transition-all duration-200 cursor-pointer group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center group-hover:bg-purple-600/30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
            <span className="text-left flex-1">Coordinator</span>
            <svg className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Demo mode notice */}
        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <p className="text-xs font-mono text-slate-600">
            Demo mode — Firebase connected
          </p>
        </div>
      </div>

      <style>{`
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}