import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup as fbSignInWithPopup, signOut } from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

let app: any;
let auth: any;
let db: any;
let googleProvider: any;
let firebaseInitError: string | null = null;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
  const databaseId = (firebaseConfig as any).firestoreDatabaseId;
  
  const settings = {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  };

  try {
    db = databaseId
      ? initializeFirestore(app, settings, databaseId)
      : initializeFirestore(app, settings);
  } catch {
    db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  }

  googleProvider = new GoogleAuthProvider();
} catch (error: any) {
  console.error("Firebase initialization failed:", error);
  firebaseInitError = error.message;
}

export { auth, db, googleProvider, firebaseInitError };

export const logoutUser = async () => {
  if (auth) {
    await signOut(auth);
  }
};

export const signInWithGoogle = async () => {
  if (auth && googleProvider) {
    return await fbSignInWithPopup(auth, googleProvider);
  }
  throw new Error("Firebase Auth is not initialized.");
};
