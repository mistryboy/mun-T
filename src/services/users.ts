import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  collection,
  where,
  getDocs,
  orderBy,
  startAt,
  endAt,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

export interface UserProfile {
  uid: string;
  username: string;
  searchableUsername: string;
  email: string;
  profilePicture: string;
  bio: string;
  online: boolean;
  lastSeen: unknown;
  createdAt: unknown;
}

/**
 * Fetch a single user profile by UID.
 */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
};

/**
 * Check if a username is already taken (case-insensitive).
 */
export const isUsernameTaken = async (username: string): Promise<boolean> => {
  const q = query(
    collection(db, 'users'),
    where('searchableUsername', '==', username.toLowerCase())
  );
  const snapshot = await getDocs(q);
  return !snapshot.empty;
};

// Reserve a username to prevent race conditions during registration
export const reserveUsername = async (uid: string, username: string): Promise<void> => {
  const docRef = doc(db, 'usernames', username.toLowerCase());
  await setDoc(docRef, { uid });
};

/**
 * Create a new user profile document in Firestore.
 */
export const createUserProfile = async (
  uid: string,
  data: {
    username: string;
    email: string;
    profilePicture?: string;
    bio?: string;
  }
): Promise<void> => {
  const profile: UserProfile = {
    uid,
    username: data.username,
    searchableUsername: data.username.toLowerCase(),
    email: data.email,
    profilePicture: data.profilePicture || '',
    bio: data.bio || '',
    online: true,
    lastSeen: serverTimestamp(),
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'users', uid), profile);
};

/**
 * Update user presence (online/offline + lastSeen).
 */
export const updateUserPresence = async (
  uid: string,
  isOnline: boolean
): Promise<void> => {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, {
    online: isOnline,
    lastSeen: serverTimestamp(),
  });
};

/**
 * Update user profile fields.
 */
export const updateUserProfile = async (
  uid: string,
  data: Partial<Pick<UserProfile, 'username' | 'bio' | 'profilePicture'>>
): Promise<void> => {
  const docRef = doc(db, 'users', uid);
  const updates: Record<string, unknown> = { ...data };
  if (data.username) {
    updates.searchableUsername = data.username.toLowerCase();
  }
  await updateDoc(docRef, updates);
};

/**
 * Search users by username prefix (case-insensitive).
 */
export const searchUsersByUsername = async (
  queryStr: string,
  currentUid?: string
): Promise<UserProfile[]> => {
  if (!queryStr.trim()) return [];

  const lowered = queryStr.toLowerCase();
  const q = query(
    collection(db, 'users'),
    orderBy('searchableUsername'),
    startAt(lowered),
    endAt(lowered + '\uf8ff')
  );

  const snapshot = await getDocs(q);
  const results: UserProfile[] = [];
  snapshot.forEach((docSnap) => {
    const profile = docSnap.data() as UserProfile;
    // Exclude current user from results
    if (currentUid && profile.uid === currentUid) return;
    results.push(profile);
  });
  return results;
};
