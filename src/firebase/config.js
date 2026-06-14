import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDMYr1s4mquUYPLN0TtfX1wIDHBDE_iqZs",
  authDomain: "milkroute-8790d.firebaseapp.com",
  projectId: "milkroute-8790d",
  storageBucket: "milkroute-8790d.firebasestorage.app",
  messagingSenderId: "31554783800",
  appId: "1:31554783800:web:9e58393ec4cf8a241834cd",
  measurementId: "G-CPZCC1V1JH",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
