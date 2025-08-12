import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Validate Firebase configuration
const validateFirebaseConfig = () => {
  const requiredFields = [
    "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_APP_ID",
  ];

  const missingFields = requiredFields.filter(
    (field) =>
      !import.meta.env[field] ||
      import.meta.env[field] === "your_firebase_api_key_here" ||
      import.meta.env[field] === "your-project-id" ||
      import.meta.env[field] === "your_app_id"
  );

  if (missingFields.length > 0) {
    throw new Error(`
🔥 Firebase Configuration Error 🔥

Missing or invalid Firebase environment variables: ${missingFields.join(", ")}

To fix this:
1. Go to https://console.firebase.google.com/
2. Create a new project or select existing project  
3. Go to Project Settings > General > Your apps
4. Add a web app if you haven't already
5. Copy the config values and update your .env file:

VITE_FIREBASE_API_KEY=your_actual_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

Also enable Authentication > Sign-in method > Google in your Firebase console.
    `);
  }
};

// Validate config before initializing
validateFirebaseConfig();

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Configure Google Auth Provider
const provider = new GoogleAuthProvider();
provider.setCustomParameters({
  hd: import.meta.env.VITE_ALLOWED_DOMAIN, // Restrict to specific domain
});

// Auth functions
export const signInWithGoogle = async (): Promise<User | null> => {
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Double-check domain restriction
    const allowedDomain = import.meta.env.VITE_ALLOWED_DOMAIN;
    if (
      allowedDomain &&
      user.email &&
      !user.email.endsWith(`@${allowedDomain}`)
    ) {
      await signOut(auth);
      throw new Error(`Access restricted to ${allowedDomain} domain only`);
    }

    return user;
  } catch (error: any) {
    console.error("Error signing in with Google:", error);

    // Provide helpful error messages for common issues
    if (error.code === "auth/invalid-api-key") {
      throw new Error(
        "Invalid Firebase API key. Please check your VITE_FIREBASE_API_KEY in .env file."
      );
    } else if (error.code === "auth/network-request-failed") {
      throw new Error("Network error. Please check your internet connection.");
    } else if (error.code === "auth/popup-blocked") {
      throw new Error(
        "Sign-in popup was blocked. Please allow popups for this site."
      );
    }

    throw error;
  }
};

export const logOut = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
    throw error;
  }
};

// User type is available directly from 'firebase/auth'
