// src/hooks/useUserSearch.ts
import { useEffect, useState } from 'react';
import { collection, query, orderBy, startAt, endAt, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { type UserProfile } from '../services/users';

/**
 * Hook to search users by username with real-time updates.
 * Excludes the current logged-in user.
 */
export const useUserSearch = (searchQuery: string) => {
  const { user } = useAuth();
  const [results, setResults] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const lowered = searchQuery.toLowerCase();
    
    // Prefix search query using searchableUsername
    const q = query(
      collection(db, 'users'),
      orderBy('searchableUsername'),
      startAt(lowered),
      endAt(lowered + '\uf8ff')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const users: UserProfile[] = [];
        snapshot.forEach((docSnap) => {
          const u = docSnap.data() as UserProfile;
          if (user && u.uid !== user.uid) {
            users.push(u);
          }
        });
        setResults(users);
        setLoading(false);
      },
      (error) => {
        console.error('[MUN-T] Error in user search subscription:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [searchQuery, user]);

  return { results, loading };
};

export default useUserSearch;
