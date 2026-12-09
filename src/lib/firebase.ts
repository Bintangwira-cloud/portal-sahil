import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBf_K6AsH77NeJBASWYlH7TNPAqKer85gA",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "tap-sahil.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "tap-sahil",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "tap-sahil.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "187741821030",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:187741821030:web:2d7517bf6c5f1b9724b5a7"
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let dbInstance: any = null;

export const getDb = () => {
  if (typeof window === "undefined") return null; // Jangan init di browser SSR
  if (dbInstance) return dbInstance;

  try {
    dbInstance = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
};

export const getServerDb = () => {
  return getFirestore(app);
};

export { app };
