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

// DOM elements
const welcomeMessage = document.getElementById('welcomeMessage');
const logoutButton = document.getElementById('logoutButton');
const searchLogsInput = document.getElementById('searchLogsInput');
const filterHostelSelect = document.getElementById('filterHostel');
const filterUserSelect = document.getElementById('filterUser');
const logsTableBody = document.getElementById('logsTableBody');
const prevPageBtn = document.getElementById('prevPageBtn');
const nextPageBtn = document.getElementById('nextPageBtn');
const currentPageInfo = document.getElementById('currentPageInfo');

// State
let allLogs = [];
let filteredLogs = [];
let currentPage = 1;
const logsPerPage = 10;
let currentUser = null;

const formatTimestamp = (timestamp) => {
  if (!timestamp || !timestamp.toDate) return 'N/A';
  return timestamp.toDate().toLocaleString();
};

const renderLogs = () => {
  if (!logsTableBody) return;
  logsTableBody.innerHTML = '';

  if (filteredLogs.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = `<td colspan="4" class="no-logs-message">No logs found.</td>`;
    logsTableBody.appendChild(row);
    if (prevPageBtn) prevPageBtn.disabled = true;
    if (nextPageBtn) nextPageBtn.disabled = true;
    if (currentPageInfo) currentPageInfo.textContent = `Page 0 of 0`;
    return;
  }

  const start = (currentPage - 1) * logsPerPage;
  const end = start + logsPerPage;
  const logsToDisplay = filteredLogs.slice(start, end);

  logsToDisplay.forEach(log => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${log.username || 'N/A'}</td>
      <td>${log.role || 'N/A'}</td>
      <td>${log.description || log.action || ''}</td>
      <td>${formatTimestamp(log.timestamp)}</td>
    `;
    logsTableBody.appendChild(row);
  });

  if (prevPageBtn) prevPageBtn.disabled = currentPage === 1;
  if (nextPageBtn) nextPageBtn.disabled = currentPage * logsPerPage >= filteredLogs.length;
  if (currentPageInfo) currentPageInfo.textContent = `Page ${currentPage} of ${Math.ceil(filteredLogs.length / logsPerPage) || 1}`;
};

const populateFilterOptions = () => {
  if (!filterHostelSelect || !filterUserSelect) return;
  const hostels = [...new Set(allLogs.map(log => log.hostel).filter(Boolean))];
  const users = [...new Set(allLogs.map(log => log.username).filter(Boolean))];

  filterHostelSelect.innerHTML = '<option value="">All Hostels</option>';
  hostels.forEach(hostel => {
    const option = document.createElement('option');
    option.value = hostel;
    option.textContent = hostel;
    filterHostelSelect.appendChild(option);
  });

  filterUserSelect.innerHTML = '<option value="">All Users</option>';
  users.forEach(user => {
    const option = document.createElement('option');
    option.value = user;
    option.textContent = user;
    filterUserSelect.appendChild(option);
  });
};

const applyFilters = () => {
  const searchTerm = (searchLogsInput?.value || '').toLowerCase();
  const selectedHostel = filterHostelSelect?.value || '';
  const selectedUser = filterUserSelect?.value || '';

  filteredLogs = allLogs.filter(log => {
    const matchesSearch = (log.description || log.action || '').toLowerCase().includes(searchTerm)
      || (log.username || '').toLowerCase().includes(searchTerm);
    const matchesHostel = !selectedHostel || log.hostel === selectedHostel;
    const matchesUser = !selectedUser || log.username === selectedUser;
    return matchesSearch && matchesHostel && matchesUser;
  });

  filteredLogs.sort((a, b) => {
    const aT = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : 0;
    const bT = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : 0;
    return bT - aT;
  });

  currentPage = 1;
  renderLogs();
};

// Init
document.addEventListener('DOMContentLoaded', () => {
  currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }
  if (welcomeMessage) {
    welcomeMessage.textContent = `Welcome, ${currentUser.username} (${currentUser.role})!`;
  }

  const logsRef = collection(db, 'logs');
  onSnapshot(logsRef, (snapshot) => {
    allLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    populateFilterOptions();
    applyFilters();
  });

  if (searchLogsInput) searchLogsInput.addEventListener('input', applyFilters);
  if (filterHostelSelect) filterHostelSelect.addEventListener('change', applyFilters);
  if (filterUserSelect) filterUserSelect.addEventListener('change', applyFilters);
  if (prevPageBtn) prevPageBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderLogs(); } });
  if (nextPageBtn) nextPageBtn.addEventListener('click', () => { if (currentPage * logsPerPage < filteredLogs.length) { currentPage++; renderLogs(); } });

  if (logoutButton) logoutButton.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
});
