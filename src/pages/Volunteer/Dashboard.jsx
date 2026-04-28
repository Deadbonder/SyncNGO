import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNeeds } from '../../hooks/useNeeds';
import { db } from '../../services/firebase';
import { updateDoc, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import MapContainer from '../../components/map/MapContainer';
import NeedMarker from '../../components/map/NeedMarker';

export default function VolunteerDashboard() {
  const { user, logout } = useAuth();
  const { needs } = useNeeds();
  const [availability, setAvailability] = useState('available');
  const [myLocation, setMyLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('not_set'); // 'not_set' | 'fetching' | 'set' | 'error'
  const [notification, setNotification] = useState(null);
  const [completingTask, setCompletingTask] = useState(null); // task being completed
  const [reportData, setReportData] = useState({ resourcesUsed: '', outcomeNotes: '' });
  const [showReportPreview, setShowReportPreview] = useState(false); // show report after completion
  const [completedReport, setCompletedReport] = useState(null); // stored report data

  // Load current location from Firestore on mount
  useEffect(() => {
    if (user?.uid) {
      const userRef = doc(db, 'users', user.uid);
      getDoc(userRef).then(snap => {
        if (snap.exists() && snap.data().location) {
          setMyLocation(snap.data().location);
          setLocationStatus('set');
        }
      });
    }
  }, [user]);

  // Filter needs assigned to this volunteer
  const myTasks = needs.filter(n => n.assignedTo === user?.uid);

  useEffect(() => {
    if (myTasks.length > 0 && notification === null) {
      const latestTask = myTasks[0];
      if (latestTask.status === 'assigned') {
        setNotification({ type: 'info', message: 'New task assigned to you!' });
        setTimeout(() => setNotification(null), 4000);
      }
    }
  }, [myTasks]);

  const toggleAvailability = async () => {
    const newStatus = availability === 'available' ? 'busy' : 'available';
    setAvailability(newStatus);
    // Persist to Firestore
    if (user?.uid) {
      await updateDoc(doc(db, 'users', user.uid), {
        availability: newStatus,
      });
    }
  };

  const setMyLocationNow = () => {
    if (!user?.uid) {
      setNotification({ type: 'error', message: 'Not logged in — try refreshing' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Check geolocation is available first
    if (!navigator.geolocation) {
      setLocationStatus('error');
      setNotification({ type: 'error', message: 'Geolocation not supported by this browser' });
      setTimeout(() => setNotification(null), 4000);
      return;
    }

    setLocationStatus('fetching');

    // Safety timeout — if GPS doesn't respond in 15s, give up
    const timeoutId = setTimeout(() => {
      setLocationStatus('error');
      setNotification({ type: 'error', message: 'GPS timeout — try outdoors or check browser permissions' });
      setTimeout(() => setNotification(null), 4000);
    }, 15000);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        clearTimeout(timeoutId);
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          // Use setDoc with merge:true — creates user doc if it doesn't exist
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            role: user.role,
            email: user.email,
            location: loc,
            availability: availability,
            updatedAt: new Date(),
          }, { merge: true });
          setMyLocation(loc);
          setLocationStatus('set');
          setNotification({ type: 'success', message: 'Location set! You can now receive task matches.' });
          setTimeout(() => setNotification(null), 3000);
        } catch (err) {
          clearTimeout(timeoutId);
          setLocationStatus('error');
          console.error('setMyLocationNow Firestore error:', err);
          // Still show the location locally even if Firestore fails
          setMyLocation(loc);
          setLocationStatus('set');
          setNotification({ type: 'error', message: 'Saved locally — Firestore sync failed' });
          setTimeout(() => setNotification(null), 4000);
        }
      },
      (err) => {
        clearTimeout(timeoutId);
        setLocationStatus('error');
        let msg = 'Could not get location — check GPS settings';
        if (err.code === 1) msg = 'Location permission denied — tap the i icon in browser bar and allow location';
        if (err.code === 2) msg = 'Location unavailable — check GPS is enabled';
        if (err.code === 3) msg = 'Location timeout — try outdoors';
        setNotification({ type: 'error', message: msg });
        setTimeout(() => setNotification(null), 4000);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleStatusUpdate = async (needId, newStatus) => {
    await updateDoc(doc(db, 'needs', needId), { status: newStatus });
    setNotification({ type: 'success', message: `Task status: ${newStatus.replace('_', ' ')}` });
    setTimeout(() => setNotification(null), 3000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'assigned': return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
      case 'en_route': return 'text-amber-400 bg-amber-600/20 border-amber-500/30';
      case 'in_progress': return 'text-purple-400 bg-purple-600/20 border-purple-500/30';
      case 'completed': return 'text-emerald-400 bg-emerald-600/20 border-emerald-500/30';
      default: return 'text-slate-400 bg-slate-600/20 border-slate-500/30';
    }
  };

  const getNextAction = (task) => {
    if (task.status === 'assigned') return { label: 'Start Route', next: 'en_route', color: 'blue' };
    if (task.status === 'en_route') return { label: 'Arrived On Site', next: 'in_progress', color: 'amber' };
    if (task.status === 'in_progress') return { label: 'Complete Task', next: 'completed', color: 'emerald' };
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 relative overflow-hidden">
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
      }} />

      {/* Notification toast */}
      {notification && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl border shadow-2xl animate-slide-down ${
          notification.type === 'success'
            ? 'bg-emerald-600/90 border-emerald-500 text-white'
            : notification.type === 'error'
            ? 'bg-red-700/90 border-red-600 text-white'
            : 'bg-blue-600/90 border-blue-500 text-white'
        }`}>
          <span className="font-mono text-sm">{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h1 className="font-mono text-lg font-bold text-white tracking-tight">Volunteer</h1>
              <p className="text-xs text-slate-500 font-mono">{user?.email || user?.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={setMyLocationNow}
              disabled={locationStatus === 'fetching'}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                locationStatus === 'set'
                  ? 'bg-blue-600/20 border-blue-500/30 text-blue-400 hover:bg-blue-600/30'
                  : locationStatus === 'fetching'
                  ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              <span className="text-sm font-mono">
                {locationStatus === 'set' ? `${myLocation?.lat?.toFixed(2)}, ${myLocation?.lng?.toFixed(2)}` :
                 locationStatus === 'fetching' ? 'Getting GPS...' :
                 'Set Location'}
              </span>
            </button>
            <button
              onClick={toggleAvailability}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                availability === 'available'
                  ? 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${availability === 'available' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
              <span className="text-sm font-mono">{availability === 'available' ? 'Available' : 'Busy'}</span>
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all text-sm font-mono"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Map section */}
      <div className="relative z-10 h-72 border-b border-slate-800">
        <MapContainer
          center={
            myTasks.filter(t => t.location)[0]?.location
              ? [myTasks.filter(t => t.location)[0].location.lat, myTasks.filter(t => t.location)[0].location.lng]
              : myLocation
                ? [myLocation.lat, myLocation.lng]
                : [20.5937, 78.9629]
          }
          zoom={13}
        >
          {myTasks.filter(t => t.location).map(task => (
            <NeedMarker key={task.id} need={task} />
          ))}
        </MapContainer>
      </div>

      {/* Tasks section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-blue-500 rounded-full shadow-lg shadow-blue-500/50" />
          <h2 className="font-mono text-xl font-bold text-white">My Tasks</h2>
          <span className="px-2 py-1 bg-blue-600/20 border border-blue-500/30 rounded text-xs font-mono text-blue-400">
            {myTasks.length}
          </span>
        </div>

        {myTasks.length === 0 ? (
          <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800/50 flex items-center justify-center">
              <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <p className="text-slate-500 font-mono text-sm">No tasks assigned</p>
            {locationStatus !== 'set' ? (
              <p className="text-amber-500 font-mono text-xs mt-2">Set your location above to start receiving task matches</p>
            ) : (
              <p className="text-slate-600 text-xs mt-1">Waiting for coordinator to assign needs</p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {myTasks.map((task, index) => {
              const nextAction = getNextAction(task);
              return (
                <div
                  key={task.id}
                  className="bg-slate-900/60 backdrop-blur-sm border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {/* Header row */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-white uppercase tracking-wide">
                        {task.type}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-mono border ${getStatusColor(task.status)}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      {task.isSOS && (
                        <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 rounded text-red-400 text-xs font-mono font-bold animate-pulse">
                          SOS
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-slate-400 text-sm leading-relaxed mb-4">
                    {task.description}
                  </p>

                  {/* Location */}
                  {task.location && (
                    <div className="flex items-center gap-2 mb-4 text-xs text-slate-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      <span className="font-mono">
                        {task.location.lat?.toFixed(4)}, {task.location.lng?.toFixed(4)}
                      </span>
                    </div>
                  )}

                  {/* Images attached */}
                  {task.images && task.images.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-xs font-mono text-slate-500">{task.images.length} photo{task.images.length > 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {task.images.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => window.open(img, '_blank')}
                            className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-700 hover:border-amber-500 transition-all group"
                          >
                            <img src={img} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center transition-all">
                              <svg className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action button */}
                  {nextAction && (
                    nextAction.next === 'completed' ? (
                      <button
                        onClick={() => setCompletingTask(task)}
                        className="w-full py-3 rounded-lg font-mono font-medium transition-all flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30"
                      >
                        <span>Complete Task</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusUpdate(task.id, nextAction.next)}
                        className={`w-full py-3 rounded-lg font-mono font-medium transition-all flex items-center justify-center gap-2 ${
                          nextAction.color === 'blue' ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30' :
                          'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/30'
                        }`}
                      >
                        <span>{nextAction.label}</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    )
                  )}
                  {/* Completed badge */}
                  {task.status === 'completed' && (
                    <div className="mt-3 p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-xl">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-emerald-400 text-sm font-mono font-bold">Task Completed</span>
                      </div>
                      {task.completedAt && (
                        <p className="text-xs text-slate-500 font-mono mb-3">
                          {task.completedAt?.toDate?.() ? task.completedAt.toDate().toLocaleString() : task.completedAt}
                        </p>
                      )}
                      {task.report && (
                        <button
                          onClick={() => {
                            setCompletedReport(task.report);
                            setShowReportPreview(true);
                          }}
                          className="text-xs font-mono text-blue-400 hover:text-blue-300 underline"
                        >
                          View Report
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Task Completion Modal */}
      {completingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            {/* Modal header */}
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-mono text-white font-bold">Complete Task</h3>
                  <p className="text-xs text-slate-400 font-mono">{completingTask.type}</p>
                </div>
              </div>
            </div>

            {/* Modal body */}
            <div className="p-6 space-y-5">
              <p className="text-slate-400 text-sm font-mono">
                Provide a few details to generate the completion report.
              </p>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wide">
                  Resources Used
                </label>
                <input
                  type="text"
                  value={reportData.resourcesUsed}
                  onChange={(e) => setReportData(d => ({ ...d, resourcesUsed: e.target.value }))}
                  placeholder="e.g. 2 first aid kits, 5 blankets, water bottles"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 font-mono text-sm placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wide">
                  Outcome Notes
                </label>
                <textarea
                  value={reportData.outcomeNotes}
                  onChange={(e) => setReportData(d => ({ ...d, outcomeNotes: e.target.value }))}
                  placeholder="Describe what was done, condition of the person/area, any follow-up needed..."
                  rows={4}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 font-mono text-sm placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                />
              </div>
            </div>

            {/* Modal footer */}
            <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700 flex items-center justify-end gap-3">
              <button
                onClick={() => { setCompletingTask(null); setReportData({ resourcesUsed: '', outcomeNotes: '' }); }}
                className="px-4 py-2 text-slate-400 hover:text-white font-mono text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const needRef = doc(db, 'needs', completingTask.id);
                  const completedAt = new Date();
                  const report = {
                    taskId: completingTask.id,
                    volunteerId: user?.uid,
                    volunteerEmail: user?.email,
                    type: completingTask.type,
                    description: completingTask.description,
                    location: completingTask.location,
                    completedAt: completedAt.toISOString(),
                    resourcesUsed: reportData.resourcesUsed || 'None reported',
                    outcomeNotes: reportData.outcomeNotes || 'No notes provided',
                    status: 'completed',
                  };
                  await updateDoc(needRef, {
                    status: 'completed',
                    completedAt: serverTimestamp(),
                    resourcesUsed: reportData.resourcesUsed || 'None reported',
                    outcomeNotes: reportData.outcomeNotes || 'No notes provided',
                    report,
                  });
                  // Update tasks doc too
                  const { collection, query, where } = await import('firebase/firestore');
                  const q = query(collection(db, 'tasks'), where('needId', '==', completingTask.id));
                  const { getDocs } = await import('firebase/firestore');
                  const snap = await getDocs(q);
                  for (const d of snap.docs) {
                    await updateDoc(doc(db, 'tasks', d.id), { status: 'completed', report });
                  }
                  setCompletingTask(null);
                  setReportData({ resourcesUsed: '', outcomeNotes: '' });
                  setCompletedReport(report);
                  setShowReportPreview(true);
                  setNotification({ type: 'success', message: 'Task completed! Report generated.' });
                  setTimeout(() => setNotification(null), 4000);
                }}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-sm rounded-lg transition-colors shadow-lg shadow-emerald-600/30"
              >
                Generate Report & Complete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Preview Modal */}
      {showReportPreview && completedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-emerald-900/30 px-6 py-4 border-b border-emerald-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-mono text-emerald-400 font-bold">Task Report</h3>
                    <p className="text-xs text-emerald-500/70 font-mono">Auto-generated on completion</p>
                  </div>
                </div>
                <button
                  onClick={() => { setShowReportPreview(false); setCompletedReport(null); }}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Type</p>
                  <p className="text-white font-mono text-sm font-bold">{completedReport.type}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Completed</p>
                  <p className="text-slate-300 font-mono text-xs">{new Date(completedReport.completedAt).toLocaleString()}</p>
                </div>
              </div>
              {completedReport.location && (
                <div>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Location</p>
                  <p className="text-slate-300 font-mono text-xs">
                    {completedReport.location.lat?.toFixed(4)}, {completedReport.location.lng?.toFixed(4)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Volunteer</p>
                <p className="text-slate-300 font-mono text-xs">{completedReport.volunteerEmail}</p>
              </div>
              <div>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Resources Used</p>
                <p className="text-white font-mono text-sm">{completedReport.resourcesUsed}</p>
              </div>
              <div>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-wide mb-1">Outcome Notes</p>
                <p className="text-slate-300 font-mono text-sm leading-relaxed">{completedReport.outcomeNotes}</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700 flex justify-end">
              <button
                onClick={() => { setShowReportPreview(false); setCompletedReport(null); }}
                className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-white font-mono text-sm rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
        .animate-fade-in { animation: fade-in 0.4s ease-out forwards; opacity: 0; }
      `}</style>
    </div>
  );
}