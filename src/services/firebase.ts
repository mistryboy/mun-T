import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Read configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'MOCK_API_KEY_FOR_COMPILING',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'MOCK_AUTH_DOMAIN_FOR_COMPILING',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mun-t-mock-project',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'mun-t-mock-project.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:0000000000000000000000',
};

// Check if credentials are correct
const isConfigured = 
  import.meta.env.VITE_FIREBASE_API_KEY && 
  import.meta.env.VITE_FIREBASE_API_KEY !== 'MOCK_API_KEY_FOR_COMPILING';

if (!isConfigured) {
  console.warn(
    '⚠️ [MUN-T Firebase Diagnostic]: Firebase environment variables are missing in your local environment. ' +
    'Please add a .env.local file in the project root to connect to your real Firebase project.'
  );
}

// Initialize Firebase App instance
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Export authenticated modules
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
