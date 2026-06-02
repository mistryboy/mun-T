import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  getUserProfile,
  createUserProfile,
  updateUserPresence,
  isUsernameTaken,
  reserveUsername,
  type UserProfile,
} from '../services/users';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // Firebase persistence defaults to LOCAL (persists across page reloads). No additional setup required.
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch user profile from Firestore
  const fetchProfile = async (uid: string) => {
    try {
      const p = await getUserProfile(uid);
      setProfile(p);
    } catch (err) {
      console.error('[MUN-T] Failed to fetch user profile:', err);
      setProfile(null);
    }
  };

  // Listen to Firebase Auth state changes (handles persistent sessions)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchProfile(firebaseUser.uid);
        // Mark user as online (presence). Heartbeat not yet implemented – will be added later.
        try {
          await updateUserPresence(firebaseUser.uid, true);
        } catch {
          // Silently ignore Firestore errors during presence update.
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await fetchProfile(cred.user.uid);
    // Set online flag after successful login
    try {
      await updateUserPresence(cred.user.uid, true);
    } catch {
      // Ignore presence update errors
    }
  };

  const register = async (
    email: string,
    username: string,
    password: string
  ): Promise<void> => {
    // 1. Create Firebase Auth account FIRST so we are authenticated for Firestore operations
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    try {
      // 2. Now authenticated — check for duplicate username (case-insensitive)
      const taken = await isUsernameTaken(username);
      if (taken) {
        // Rollback: delete the auth account we just created
        await cred.user.delete();
        throw new Error('Username is already taken. Please choose a different one.');
      }

      // 3. Create Firestore user profile (includes profilePicture & bio defaults)
      await createUserProfile(cred.user.uid, {
        username,
        email,
      });

      // 4. Reserve the username to prevent race conditions
      await reserveUsername(cred.user.uid, username);

      // 5. Fetch the newly created profile for context
      await fetchProfile(cred.user.uid);
    } catch (err: any) {
      // If the error is NOT the username-taken error (which already rolled back),
      // try to clean up the orphaned auth account
      if (err?.message !== 'Username is already taken. Please choose a different one.') {
        try {
          await cred.user.delete();
        } catch {
          // Best-effort cleanup
        }
      }
      throw err;
    }
  };

  const logout = async (): Promise<void> => {
    if (user) {
      // Update presence to offline on logout
      try {
        await updateUserPresence(user.uid, false);
      } catch {
        // Ignore presence update errors
      }
    }
    await signOut(auth);
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email);
  };

  const refreshProfile = async (): Promise<void> => {
    if (user) {
      await fetchProfile(user.uid);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        logout,
        resetPassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
