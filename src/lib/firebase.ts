import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyAMdJMGsSYIQzNxkaCBZkw8XhsGxK8V-ik',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'watan-restaurant.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'watan-restaurant',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'watan-restaurant.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '394335411600',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:394335411600:web:75fdeade9be70092eba715',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-KCHLV9VRNC',
};

const globalForFirebase = globalThis as typeof globalThis & {
  __watanFirebaseApp?: FirebaseApp;
  __watanFirestoreDb?: Firestore;
};

export function getFirebaseApp(): FirebaseApp {
  if (globalForFirebase.__watanFirebaseApp) {
    return globalForFirebase.__watanFirebaseApp;
  }
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  globalForFirebase.__watanFirebaseApp = app;
  return app;
}

export function getDb(): Firestore {
  if (globalForFirebase.__watanFirestoreDb) {
    return globalForFirebase.__watanFirestoreDb;
  }
  const app = getFirebaseApp();
  let db: Firestore;
  try {
    db = initializeFirestore(app, {
      localCache: memoryLocalCache(),
      experimentalForceLongPolling: true,
    });
  } catch {
    db = getFirestore(app);
  }
  globalForFirebase.__watanFirestoreDb = db;
  return db;
}

export const isFirebaseClientReady = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);
