import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useToast } from '../context/ToastContext';

export function useTasks(volunteerId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    if (!volunteerId) return;

    const q = query(
      collection(db, 'needs'),
      where('assignedTo', '==', volunteerId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setTasks(tasksData);
      setLoading(false);

      // WARNING 3: Push Notification Trap - use Firestore onSnapshot instead of FCM
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          showToast('New task assigned!', 'success');
          playSound();
        }
      });
    }, []);

    return unsubscribe;
  }, [volunteerId, showToast]);

  const updateTaskStatus = async (taskId, status) => {
    await updateDoc(doc(db, 'needs', taskId), { status });
  };

  return { tasks, loading, updateTaskStatus };
}

function playSound() {
  // Simple beep using Web Audio API
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 800;
    gainNode.gain.value = 0.1;
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.1);
  } catch (e) {
    // Ignore audio errors
  }
}
