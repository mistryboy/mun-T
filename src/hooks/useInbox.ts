import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { subscribeToInbox, type ChatRoom } from '../services/chats';
import { type UserProfile } from '../services/users';

export interface InboxThread {
  room: ChatRoom;
  otherUser: UserProfile | null;
}

/**
 * Real-time inbox hook.
 * Subscribes to chatrooms where the current user is a participant,
 * and maintains real-time listeners for each partner's profile page.
 */
export const useInbox = () => {
  const { user } = useAuth();
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setThreads([]);
      setLoading(false);
      return;
    }

    // Active sub-listeners for other user profiles
    const profileUnsubscribes: Record<string, () => void> = {};

    const unsubscribeInbox = subscribeToInbox(user.uid, (rooms) => {
      // Create a set of other user IDs to check which listeners to keep/add
      const activeOtherUids = new Set<string>();

      // Update threads list in state, utilizing real-time profile listeners
      setThreads((prevThreads) => {
        const newThreads: InboxThread[] = rooms.map((room) => {
          const otherUid = room.participants.find((p) => p !== user.uid);
          
          if (!otherUid) {
            return { room, otherUser: null };
          }

          activeOtherUids.add(otherUid);

          // Retrieve if we already have this user's profile in the local state
          const existingThread = prevThreads.find((t) => t.otherUser?.uid === otherUid);
          const currentProfile = existingThread ? existingThread.otherUser : null;

          // If no listener exists for this user, spin one up
          if (!profileUnsubscribes[otherUid]) {
            const docRef = doc(db, 'users', otherUid);
            const unsubProfile = onSnapshot(
              docRef,
              (docSnap) => {
                if (docSnap.exists()) {
                  const updatedProfile = docSnap.data() as UserProfile;
                  setThreads((currentThreads) =>
                    currentThreads.map((t) =>
                      t.room.participants.includes(otherUid)
                        ? { ...t, otherUser: updatedProfile }
                        : t
                    )
                  );
                }
              },
              (err) => {
                console.error('[MUN-T] Error subscribing to inbox partner profile:', err);
              }
            );
            profileUnsubscribes[otherUid] = unsubProfile;
          }

          return { room, otherUser: currentProfile };
        });

        // Clean up listeners for users no longer in the inbox list
        Object.keys(profileUnsubscribes).forEach((uid) => {
          if (!activeOtherUids.has(uid)) {
            profileUnsubscribes[uid]();
            delete profileUnsubscribes[uid];
          }
        });

        return newThreads;
      });

      setLoading(false);
    });

    return () => {
      unsubscribeInbox();
      Object.values(profileUnsubscribes).forEach((unsub) => unsub());
    };
  }, [user]);

  return { threads, loading };
};

export default useInbox;
