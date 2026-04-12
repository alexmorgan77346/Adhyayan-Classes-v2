/* ============================================================
   ADHYAYAN CLASSES — firebase.js
   Firebase initialization (ES Module)
   ============================================================ */

import { initializeApp }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth }        from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore }   from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage }     from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCqeE4yTNm5GTZr8cuH-huOzcrLU-uIlXs",
  authDomain: "adhyayan-firebase.firebaseapp.com",
  projectId: "adhyayan-firebase",
  storageBucket: "adhyayan-firebase.firebasestorage.app",
  messagingSenderId: "1064281125838",
  appId: "1:1064281125838:web:f854a64775811e021f319f"
};

const app = initializeApp(firebaseConfig);

export const auth    = getAuth(app);
export const db      = getFirestore(app);
export const storage = getStorage(app);
