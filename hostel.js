 // Import necessary Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, addDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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
const hostelCardsContainer = document.getElementById('hostelCardsContainer');
const hostelFormSection = document.getElementById('hostelFormSection');
const hostelNameInput = document.getElementById('hostelName');
const wardenSelect = document.getElementById('wardenSelect');
const wardenInput = document.getElementById('wardenInput');
const hostelImageInput = document.getElementById('hostelImage');
const addHostelBtn = document.getElementById('addHostelBtn');
let currentEditingHostelId = null;
const hostelMessage = document.getElementById('hostelMessage');

// Modal for deletion confirmation
const deleteModal = document.getElementById('deleteModal');
const deleteHostelName = document.getElementById('deleteHostelName');
const deleteReason = document.getElementById('deleteReason');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const deleterName = document.getElementById('deleterName');
const deleterRole = document.getElementById('deleterRole');
const deleterContact = document.getElementById('deleterContact');
const deleteModalMessage = document.getElementById('deleteModalMessage');

// Store all hostels and users in a global variable
let allHostels = [];
let allUsers = [];
let hostelToDelete = null;
let currentUsername = '';
let currentUserRole = '';

// --- Helper Functions ---
const showMessage = (element, message, color) => {
    if (element) {
        element.textContent = message;
        element.style.color = color;
    }
};

const clearForm = () => {
    if (hostelNameInput) hostelNameInput.value = '';
    if (wardenSelect) wardenSelect.value = '';
    if (hostelImageInput) hostelImageInput.value = '';
};

const hideDeleteModal = () => {
    hostelToDelete = null;
    if (deleteModal) deleteModal.style.display = 'none';
    if (deleteReason) deleteReason.value = '';
    showMessage(deleteModalMessage, '', '');
};

const showDeleteModal = (hostelName) => {
    hostelToDelete = hostelName;
    if (deleteHostelName) deleteHostelName.value = hostelName;
    if (deleterName) deleterName.textContent = currentUsername;
    if (deleterRole) deleterRole.textContent = currentUserRole;
    // Assuming contact info is not stored in user profile, just showing N/A
    if (deleterContact) deleterContact.textContent = "N/A";
    if (deleteModal) deleteModal.style.display = 'flex';
};


// --- Firebase Interactions ---

// This function adds a new hostel to Firestore
const addHostel = async () => {
    const hostelName = hostelNameInput.value.trim();
    const wardenId = (wardenSelect?.value || '').trim();
    const wardenName = (wardenInput?.value || '').trim();
    const hostelImage = hostelImageInput.value.trim();

    // Check for empty fields
    if (!hostelName || (!wardenId && !wardenName)) {
        showMessage(hostelMessage, 'Please fill in all required fields.', 'red');
        return;
    }

    // Prepare hostel data
    const hostelData = {
        name: hostelName,
        warden: wardenId || wardenName,
        imageUrl: hostelImage,
        createdAt: serverTimestamp()
    };

    try {
        if (currentEditingHostelId) {
            // Update
            await setDoc(doc(db, 'hostels', currentEditingHostelId), hostelData, { merge: true });
            showMessage(hostelMessage, 'Hostel updated successfully!', 'green');
            currentEditingHostelId = null;
            addHostelBtn.textContent = 'Add Hostel';
        } else {
            // Add
            const newHostelRef = await addDoc(collection(db, 'hostels'), hostelData);
            console.log("New hostel added with ID: ", newHostelRef.id);
            showMessage(hostelMessage, 'Hostel added successfully!', 'green');
        }
        
        clearForm();
        setTimeout(() => showMessage(hostelMessage, '', ''), 3000); // Clear message after 3 seconds

        // Log the activity
        await addDoc(collection(db, 'logs'), {
            timestamp: serverTimestamp(),
            action: currentEditingHostelId ? 'updateHostel' : 'addHostel',
            description: `Hostel '${hostelName}' ${currentEditingHostelId ? 'updated' : 'added'} by '${currentUsername}'.`,
            username: currentUsername
        });

    } catch (e) {
        console.error("Error adding document: ", e);
        showMessage(hostelMessage, 'Error adding hostel. Please try again.', 'red');
    }
};

// This function handles hostel deletion
const deleteHostel = async () => {
    const reason = deleteReason.value.trim();

    if (!reason) {
        showMessage(deleteModalMessage, 'Please provide a reason for deletion.', 'red');
        return;
    }

    try {
        const hostelRef = doc(db, 'hostels', hostelToDelete);
        await deleteDoc(hostelRef);
        console.log(`Hostel '${hostelToDelete}' deleted.`);

        showMessage(deleteModalMessage, 'Deletion request sent successfully!', 'green');
        setTimeout(() => hideDeleteModal(), 2000);

        // Log the activity
        await addDoc(collection(db, 'logs'), {
            timestamp: serverTimestamp(),
            action: 'deleteHostel',
            description: `Hostel '${hostelToDelete}' deletion requested by user '${currentUsername}' with reason: '${reason}'.`,
            username: currentUsername
        });
    } catch (e) {
        console.error("Error deleting document: ", e);
        showMessage(deleteModalMessage, 'Error deleting hostel. Please try again.', 'red');
    }
};

// This function fetches all users and populates the warden dropdown
const fetchUsersAndPopulateWardenSelect = () => {
    const usersRef = collection(db, 'users');
    onSnapshot(usersRef, (snapshot) => {
        allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (wardenSelect) {
            wardenSelect.innerHTML = '<option value="">Select a Warden</option>';
            const wardens = allUsers.filter(user => user.role === 'warden');
            wardens.forEach(warden => {
                const option = document.createElement('option');
                option.value = warden.id;
                option.textContent = warden.username;
                wardenSelect.appendChild(option);
            });
        }
    });
};

// This function fetches all hostels and renders the cards
const fetchHostels = () => {
    const hostelsRef = collection(db, 'hostels');
    onSnapshot(hostelsRef, (snapshot) => {
        allHostels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // If no hostels exist, create the default 5 hostels
        if (allHostels.length === 0) {
            createDefaultHostels();
        } else {
            renderHostelCards(allHostels);
        }
    });
};

// Create default hostels
const createDefaultHostels = async () => {
    const defaultHostels = [
        { name: 'Magsi', imageUrl: '../images.1/h1.jpg' },
        { name: 'Armabel', imageUrl: '../images.1/h2.jfif' },
        { name: 'Porali', imageUrl: '../images.1/h3.jfif' },
        { name: 'Hingol', imageUrl: '../images.1/h4.jfif' },
        { name: 'Girls Hostel', imageUrl: '../images.1/host2.jfif' }
    ];

    try {
        for (const hostel of defaultHostels) {
            await addDoc(collection(db, 'hostels'), {
                name: hostel.name,
                imageUrl: hostel.imageUrl,
                createdAt: serverTimestamp()
            });
        }
        console.log('Default hostels created successfully');
    } catch (error) {
        console.error('Error creating default hostels:', error);
    }
};

const renderHostelCards = (hostels) => {
    if (!hostelCardsContainer) return;

    hostelCardsContainer.innerHTML = '';
    hostels.forEach(hostel => {
        const card = document.createElement('div');
        card.className = 'hostel-card';
        card.innerHTML = `
            <img src="${hostel.imageUrl || 'https://placehold.co/400x250/e0e0e0/333333?text=No+Image'}" alt="${hostel.name}">
            <div class="card-info">
                <h3>${hostel.name}</h3>
                <p>Warden: ${allUsers.find(user => user.id === hostel.warden)?.username || 'N/A'}</p>
                <div class="card-actions">
                    <button class="action-button edit-button" data-id="${hostel.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="action-button delete-button" data-id="${hostel.id}">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </div>
            </div>
        `;
        hostelCardsContainer.appendChild(card);
    });

    // Add event listeners for edit and delete buttons after rendering
    document.querySelectorAll('.delete-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const hostelId = e.target.closest('.delete-button').dataset.id;
            const hostel = allHostels.find(h => h.id === hostelId);
            if (hostel) {
                showDeleteModal(hostel.id);
            }
        });
    });

    document.querySelectorAll('.edit-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const hostelId = e.target.closest('.edit-button').dataset.id;
            const hostel = allHostels.find(h => h.id === hostelId);
            if (hostel) {
                // Pre-populate form for editing
                if (hostelNameInput) hostelNameInput.value = hostel.name;
                if (wardenSelect) wardenSelect.value = hostel.warden;
                if (wardenInput) wardenInput.value = hostel.warden;
                if (hostelImageInput) hostelImageInput.value = hostel.imageUrl;
                currentEditingHostelId = hostel.id;
                addHostelBtn.textContent = 'Update Hostel';
            }
        });
    });
};

// --- Authentication and Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    currentUsername = user.username;
    currentUserRole = user.role;
    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome, ${currentUsername} (${currentUserRole})!`;
    }

    // Start fetching data after successful authentication
    fetchUsersAndPopulateWardenSelect();
    fetchHostels();

    // Event listeners for form and modals
    if (addHostelBtn) addHostelBtn.addEventListener('click', addHostel);
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', deleteHostel);
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', hideDeleteModal);
    if (deleteModal) deleteModal.querySelector('.close-button').addEventListener('click', hideDeleteModal);

    // Logout functionality
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            localStorage.removeItem('user');
            window.location.href = 'login.html';
        });
    }
});
