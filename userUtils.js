import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { app } from './firebase-config.js';

const db = getFirestore(app);

export async function getUserProfile(uid) {
    const userProfileRef = doc(db, 'users', uid);
    const userProfileSnap = await getDoc(userProfileRef);

    if (userProfileSnap.exists()) {
        return userProfileSnap.data();
    } else {
        // Handle case where user profile doesn't exist in Firestore
        return null;
    }
}