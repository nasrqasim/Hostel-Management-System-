import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAR47QeyP_K4E2_8bG3erR9MfgO3sc2pP4",
  authDomain: "hostel-management-system-e8a6d.firebaseapp.com",
  projectId: "hostel-management-system-e8a6d",
  storageBucket: "hostel-management-system-e8a6d.firebasestorage.app",
  messagingSenderId: "706430783849",
  appId: "1:706430783849:web:7c02cd8398cbb6e6fd6df8",
  measurementId: "G-NQLT3RCVR5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginForm = document.getElementById('loginForm');
const errorMessage = document.getElementById('errorMessage');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usernameInput = document.getElementById('username').value;
    const passwordInput = document.getElementById('password').value;

    try {
        // For demo purposes, we'll use a simple authentication
        // In a real system, you would have proper user management
        if (usernameInput === 'admin' && passwordInput === 'admin123') {
            // Create a simple user session
            localStorage.setItem('user', JSON.stringify({
                uid: 'demo-user-id',
                username: 'admin',
                role: 'admin',
                email: 'admin@luawms.edu.pk'
            }));
            window.location.href = 'dashboard.html';
        } else if (usernameInput === 'warden' && passwordInput === 'warden123') {
            localStorage.setItem('user', JSON.stringify({
                uid: 'demo-warden-id',
                username: 'warden',
                role: 'warden',
                email: 'warden@luawms.edu.pk'
            }));
            window.location.href = 'dashboard.html';
        } else {
            errorMessage.textContent = 'Invalid username or password. Try admin/admin123 or warden/warden123';
        }
    } catch (error) {
        console.error("Login Error:", error);
        errorMessage.textContent = 'Login failed. Please try again.';
    }
});
