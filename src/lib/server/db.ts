import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBf_K6AsH77NeJBASWYlH7TNPAqKer85gA",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "tap-sahil.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "tap-sahil",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "tap-sahil.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "187741821030",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:187741821030:web:2d7517bf6c5f1b9724b5a7"
};

let serverApp: FirebaseApp;
let serverDb: Firestore;

export function getServerDb(): Firestore {
  if (!serverDb) {
    serverApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    serverDb = getFirestore(serverApp);
  }
  return serverDb;
}
