 // Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, doc, getDoc, collection, onSnapshot, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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
const db = getFirestore(app);

// DOM elements
const welcomeMessage = document.getElementById('welcomeMessage');
const logoutButton = document.getElementById('logoutButton');
const totalStudentsEl = document.getElementById('totalStudents');
const totalUsersEl = document.getElementById('totalUsers');
const recentActivityList = document.getElementById('recentActivityList');
const searchBar = document.getElementById('searchBar');

let allStudents = [];
let allUsers = [];

/**
 * Updates the dashboard with real-time data from Firestore.
 */
const updateDashboard = () => {
    // Listen for real-time updates on students
    const studentsRef = collection(db, 'students');
    onSnapshot(studentsRef, (snapshot) => {
        allStudents = snapshot.docs.map(doc => doc.data());
        if (totalStudentsEl) {
            totalStudentsEl.textContent = snapshot.size;
        }
    });

    // Listen for real-time updates on users
    const usersRef = collection(db, 'users');
    onSnapshot(usersRef, (snapshot) => {
        allUsers = snapshot.docs.map(doc => doc.data());
        if (totalUsersEl) {
            totalUsersEl.textContent = snapshot.size;
        }
    });

    // Listen for real-time updates on recent activity logs
    const logsRef = collection(db, 'logs');
    onSnapshot(logsRef, (snapshot) => {
        const recentLogs = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => b.timestamp - a.timestamp) // Sort by timestamp, latest first
            .slice(0, 5); // Get the 5 most recent activities

        if (recentActivityList) {
            recentActivityList.innerHTML = '';
            recentLogs.forEach(log => {
                const item = document.createElement('div');
                item.className = 'activity-item';
                const date = log.timestamp ? new Date(log.timestamp.seconds * 1000).toLocaleString() : 'N/A';
                item.innerHTML = `
                    <span class="activity-timestamp">${date}</span>
                    <span class="activity-description">${log.description || log.action}</span>
                `;
                recentActivityList.appendChild(item);
            });
        }
    });
};

// Handle authentication state change
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome, ${user.username} (${user.role})!`;
    }
    
    updateDashboard();
});

// Logout functionality
logoutButton.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
});

// Add search functionality for the dashboard search bar
searchBar.addEventListener('input', (event) => {
    const searchTerm = event.target.value.toLowerCase();
    // This search is for demonstrative purposes and doesn't filter the actual dashboard data.
    console.log(`Searching for: ${searchTerm}`);
});
