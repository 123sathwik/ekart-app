import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore'; // Import firestore
import { getStorage } from 'firebase/storage'; // Import storage

// TODO: Replace the following with your app's Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyBowBxGjMQ0r5Z8xuXRG5K0hbmHnsjRnGc",
  authDomain: "ekart-app-3d079.firebaseapp.com",
  projectId: "ekart-app-3d079",
  storageBucket: "ekart-app-3d079.firebasestorage.app",
  messagingSenderId: "387449893878",
  appId: "1:387449893878:web:31328d066a7f4e35664dd7"
};


// Initialize Firebase
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const db = getFirestore(app);
const storage = getStorage(app);

export { app, db, storage };
