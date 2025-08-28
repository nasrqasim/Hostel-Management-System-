 // Import Firebase modules required for the application
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, doc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, addDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM elements for the users page
const welcomeMessage = document.getElementById('welcomeMessage');
const logoutButton = document.getElementById('logoutButton');
const usersContainer = document.getElementById('usersContainer');
const addUserSection = document.getElementById('addUserSection');
const usernameInput = document.getElementById('usernameInput');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const roleSelect = document.getElementById('roleSelect');
const assignedHostelsInput = document.getElementById('assignedHostelsInput');
const addUserBtn = document.getElementById('addUserBtn');
const userMessage = document.getElementById('userMessage');
const searchBar = document.getElementById('searchBar');

// Delete modal elements
const deleteModal = document.getElementById('deleteModal');
const deleteUserName = document.getElementById('deleteUserName');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

// State variables
let allUsers = [];
let userToDelete = null;

/**
 * Helper function to show a message to the user.
 * @param {string} message The message to display.
 * @param {string} color The color of the message (e.g., 'green', 'red').
 */
const showMessage = (message, color) => {
    if (userMessage) {
        userMessage.textContent = message;
        userMessage.style.color = color;
    }
};

/**
 * Renders the users table with the provided data.
 * @param {Array} usersToRender The array of user objects to render.
 */
const renderUsers = (usersToRender) => {
    if (usersContainer) {
        usersContainer.innerHTML = '';
        usersToRender.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            userCard.dataset.uid = user.id; // Store Firestore document ID
            const assignedHostels = user.assignedHostels ? user.assignedHostels.join(', ') : 'N/A';
            userCard.innerHTML = `
                <div class="user-details">
                    <h3>${user.username}</h3>
                    <p><strong>Email:</strong> ${user.email}</p>
                    <p><strong>Role:</strong> ${user.role}</p>
                    <p><strong>Assigned Hostels:</strong> ${assignedHostels}</p>
                </div>
                <div class="user-actions">
                    <button class="action-button edit-btn"><i class="fas fa-edit"></i></button>
                    <button class="action-button delete-btn"><i class="fas fa-trash-alt"></i></button>
                </div>
            `;
            usersContainer.appendChild(userCard);
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const uid = e.target.closest('.user-card').dataset.uid;
                editUser(uid);
            });
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const uid = e.target.closest('.user-card').dataset.uid;
                const user = allUsers.find(u => u.id === uid);
                if (user) {
                    showDeleteModal(user);
                }
            });
        });
    }
};

/**
 * Handles adding a new user.
 */
const addUser = async () => {
    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    const role = roleSelect.value;
    const assignedHostels = assignedHostelsInput.value.split(',').map(h => h.trim()).filter(h => h);

    if (!username || !email || !password || !role) {
        showMessage('All fields are required!', 'red');
        return;
    }
    
    // Check if a user with this username already exists
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('username', '==', username));
    const userSnapshot = await getDocs(q);
    if (!userSnapshot.empty) {
        showMessage('Username already exists. Please choose a different one.', 'red');
        return;
    }
    
    try {
        // Create user profile in Firestore (simplified for demo)
        const userData = {
            username: username,
            email: email,
            role: role,
            assignedHostels: role === 'warden' ? assignedHostels : [],
            createdAt: serverTimestamp()
        };

        await setDoc(doc(usersRef), userData);

        showMessage('User added successfully!', 'green');
        clearForm();
    } catch (error) {
        console.error("Error adding user:", error);
        showMessage('Failed to add user. Please try again.', 'red');
    }
};

/**
 * Handles the deletion of a user.
 */
const deleteUser = async () => {
    if (!userToDelete) return;
    try {
        // Delete user document from Firestore
        const userRef = doc(db, 'users', userToDelete.id);
        await deleteDoc(userRef);
        
        showMessage('User deleted successfully!', 'green');
        hideDeleteModal();
    } catch (error) {
        console.error("Error deleting user:", error);
        showMessage("Failed to delete user. Please try again.", "red");
    }
};

/**
 * Shows the delete confirmation modal.
 * @param {object} user The user object to be deleted.
 */
const showDeleteModal = (user) => {
    userToDelete = user;
    if (deleteUserName) deleteUserName.textContent = user.username;
    if (deleteModal) deleteModal.style.display = 'flex';
};

/**
 * Hides the delete confirmation modal.
 */
const hideDeleteModal = () => {
    userToDelete = null;
    if (deleteModal) deleteModal.style.display = 'none';
};

/**
 * Clears the user form inputs.
 */
const clearForm = () => {
    usernameInput.value = '';
    emailInput.value = '';
    passwordInput.value = '';
    roleSelect.value = 'warden';
    assignedHostelsInput.value = '';
};

// --- Authentication and Data Loading ---

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome, ${user.username} (${user.role})!`;
    }

    // Listen for real-time updates on users
    const usersRef = collection(db, 'users');
    onSnapshot(usersRef, (snapshot) => {
        allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderUsers(allUsers);
    });
});

// --- Event Listeners ---

addUserBtn.addEventListener('click', addUser);
if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', deleteUser);
if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', hideDeleteModal);

logoutButton.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
});

// Search functionality
searchBar.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filteredUsers = allUsers.filter(user => {
        const assignedHostels = user.assignedHostels ? user.assignedHostels.join(', ') : '';
        return user.username.toLowerCase().includes(searchTerm) ||
               user.email.toLowerCase().includes(searchTerm) ||
               user.role.toLowerCase().includes(searchTerm) ||
               assignedHostels.toLowerCase().includes(searchTerm);
    });
    renderUsers(filteredUsers);
});
