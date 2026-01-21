import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// TODO: Replace with your actual Firebase project configuration
// You can get this from the Firebase Console specific to your project
const firebaseConfig = {
    apiKey: "AIzaSyAT6wegc7Oi5BPz8kbiVriJbFkBjuLRQh8",
    authDomain: "ai-powered-fitness-mirror.firebaseapp.com",
    projectId: "ai-powered-fitness-mirror",
    storageBucket: "ai-powered-fitness-mirror.firebasestorage.app",
    messagingSenderId: "845845703956",
    appId: "1:845845703956:web:c83bb588e0845ab5372601"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Function to initialize backend (sign in anonymously)
export const initializeBackend = () => {
    return signInAnonymously(auth)
        .then((userCredential) => {
            // Signed in 
            const user = userCredential.user;
            console.log("Signed in anonymously as:", user.uid);
            return user;
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.error("Anonymous auth error:", errorCode, errorMessage);
            throw error;
        });
};

export { auth, db, storage };
