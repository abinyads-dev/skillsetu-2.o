import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  Auth,
  User,
} from 'firebase/auth';

// TODO: Replace these values with your Firebase project settings
const firebaseConfig = {
  apiKey: "AIzaSyDpqqASYD8ajoRUqhOqM-uIZi3bmfUTx24",
  authDomain: "skillsetu-ac11c.firebaseapp.com",
  projectId: "skillsetu-ac11c",
  storageBucket: "skillsetu-ac11c.firebasestorage.app",
  messagingSenderId: "658017057983",
  appId: "1:658017057983:web:a366db10a7725a38ba1a0a",
};

const app = initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

export const signUpWithEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const logout = () => signOut(auth);

export const listenToAuthState = (handler: (user: User | null) => void) =>
  onAuthStateChanged(auth, handler);
