import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    const hostelGrid = document.querySelector('.hostel-grid');
    const mainSearchBar = document.getElementById('mainSearchBar');
    const clearSearchBarBtn = document.getElementById('clearSearchBar');
    const searchButton = document.querySelector('.search-button');

    const renderHostels = (hostels) => {
        if (!hostelGrid) return;
        hostelGrid.innerHTML = '';
        hostels.forEach(h => {
            const card = document.createElement('div');
            card.className = 'hostel-card';
            card.dataset.hostel = h.name;
            card.innerHTML = `
                <img src="${h.imageUrl || '../images.1/h1.jpg'}" alt="${h.name} Hostel" onerror="this.onerror=null;this.src='https://placehold.co/400x250/e0e0e0/333333?text=${encodeURIComponent(h.name)}+Hostel';">
                <h3>${h.name} Hostel</h3>
            `;
            hostelGrid.appendChild(card);
        });
    };

    // Real-time hostels feed
    const hostelsRef = collection(db, 'hostels');
    onSnapshot(hostelsRef, (snapshot) => {
        const hostels = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderHostels(hostels);
    });

    const performSearch = () => {
        const term = (mainSearchBar?.value || '').toLowerCase();
        document.querySelectorAll('.hostel-card').forEach(card => {
            const name = (card.dataset.hostel || '').toLowerCase();
            card.style.display = !term || name.includes(term) ? '' : 'none';
        });
    };

    if (mainSearchBar && clearSearchBarBtn && searchButton) {
        mainSearchBar.addEventListener('input', () => {
            clearSearchBarBtn.style.visibility = mainSearchBar.value.length > 0 ? 'visible' : 'hidden';
        });
        clearSearchBarBtn.addEventListener('click', () => {
            mainSearchBar.value = '';
            clearSearchBarBtn.style.visibility = 'hidden';
            performSearch();
        });
        searchButton.addEventListener('click', performSearch);
        mainSearchBar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                performSearch();
            }
        });
    }
});
