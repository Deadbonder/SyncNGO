import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import FieldWorkerDashboard from './pages/FieldWorker/Dashboard';
import VolunteerDashboard from './pages/Volunteer/Dashboard';
import CoordinatorDashboard from './pages/Coordinator/Dashboard';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/login" />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/field-worker" element={
        <ProtectedRoute allowedRoles={['field_worker']}>
          <FieldWorkerDashboard />
        </ProtectedRoute>
      } />
      <Route path="/volunteer" element={
        <ProtectedRoute allowedRoles={['volunteer']}>
          <VolunteerDashboard />
        </ProtectedRoute>
      } />
      <Route path="/coordinator" element={
        <ProtectedRoute allowedRoles={['coordinator']}>
          <CoordinatorDashboard />
        </ProtectedRoute>
      } />
      <Route path="/" element={<Navigate to="/login" />} />
    </Routes>
  );
}
