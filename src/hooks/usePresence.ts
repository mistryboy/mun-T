import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateUserPresence } from '../services/users';

const HEARTBEAT_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Presence hook that:
 * 1. Sets online=true when mounted (user is on the app).
 * 2. Heartbeats lastSeen every 2 minutes.
 * 3. Sets online=false on beforeunload and component unmount.
 */
export const usePresence = () => {
  const { user } = useAuth();
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!user) return;

    const uid = user.uid;

    // Set online immediately
    updateUserPresence(uid, true).catch(() => {});

    // Start heartbeat
    heartbeatRef.current = setInterval(() => {
      updateUserPresence(uid, true).catch(() => {});
    }, HEARTBEAT_INTERVAL_MS);

    // Handle browser close / tab close
    const handleBeforeUnload = () => {
      // Use sendBeacon pattern via fetch keepalive for reliability
      updateUserPresence(uid, false).catch(() => {});
    };

    // Handle visibility change (tab hidden)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        updateUserPresence(uid, false).catch(() => {});
      } else if (document.visibilityState === 'visible') {
        updateUserPresence(uid, true).catch(() => {});
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      // Cleanup: set offline
      updateUserPresence(uid, false).catch(() => {});

      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
      }

      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user]);
};

export default usePresence;
