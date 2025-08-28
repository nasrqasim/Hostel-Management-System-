// Fee Management System for LUAWMS Hostel Management
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, where, serverTimestamp, updateDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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
const paymentForm = document.getElementById('paymentForm');
const registrationNumberInput = document.getElementById('registrationNumberInput');
const challanNumberInput = document.getElementById('challanNumberInput');
const semesterSelect = document.getElementById('semesterSelect');
const paymentMessage = document.getElementById('paymentMessage');
const checkDefaultersBtn = document.getElementById('checkDefaultersBtn');
const defaultersTableBody = document.getElementById('defaultersTableBody');
const challansTableBody = document.getElementById('challansTableBody');
const statusFilter = document.getElementById('statusFilter');
const searchChallansInput = document.getElementById('searchChallansInput');

// Global variables
let allStudents = [];
let allChallans = [];
let currentUser = null;

// Fee amounts per semester
const HOSTEL_FEE_AMOUNT = 15000; // PKR per semester

// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    currentUser = user;
    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome, ${user.username} (${user.role})!`;
    }
    
    // Initialize the page
    initializePage();
});

// Function to display messages
const showMessage = (element, message, color) => {
    if (element) {
        element.textContent = message;
        element.style.color = color;
        setTimeout(() => {
            element.textContent = '';
        }, 3000);
    }
};

// Initialize the page
const initializePage = () => {
    loadStudents();
    loadChallans();
    setupEventListeners();
};

// Load students for payment/defaulter operations
const loadStudents = () => {
    const studentsRef = collection(db, 'students');
    onSnapshot(studentsRef, (snapshot) => {
        allStudents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    });
};

// Load challans (existing records)
const loadChallans = () => {
    const challansRef = collection(db, 'challans');
    onSnapshot(challansRef, (snapshot) => {
        allChallans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderChallansTable(allChallans);
    });
};

// Mark challan as paid using Registration Number + Challan Number
const markChallanAsPaid = async (e) => {
    e.preventDefault();
    
    const challanNumber = (challanNumberInput?.value || '').trim();
    const registrationNumber = (registrationNumberInput?.value || '').trim();
    const semester = parseInt(semesterSelect?.value || '');
    
    if (!challanNumber || !registrationNumber || !semester) {
        showMessage(paymentMessage, 'Enter Registration No., Semester and Challan No.', 'red');
        return;
    }
    
    try {
        // Find the student by registration number
        const student = allStudents.find(s => (s.registrationNumber || '').toLowerCase() === registrationNumber.toLowerCase());
        if (!student) {
            showMessage(paymentMessage, 'Student not found.', 'red');
            return;
        }

        // Record a payment entry
        await setDoc(doc(collection(db, 'payments')), {
            studentId: student.id,
            registrationNumber: student.registrationNumber,
            challanNumber,
            semester,
            amount: HOSTEL_FEE_AMOUNT,
            status: 'paid',
            paidAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        // Update student status and semester fee table
        await updateStudentFeeStatus(student.id, 'paid', challanNumber, semester);

        showMessage(paymentMessage, 'Challan marked as paid successfully!', 'green');
        paymentForm.reset();
        
    } catch (error) {
        console.error('Error marking challan as paid:', error);
        showMessage(paymentMessage, 'Failed to mark challan as paid. Please try again.', 'red');
    }
};

// Check for defaulters based on student records
const checkDefaulters = async () => {
    try {
        const now = Date.now();
        const twentyDaysMs = 20 * 24 * 60 * 60 * 1000;
        const defaulters = allStudents
            .filter(s => (s.hostelFee || 'pending') !== 'paid')
            .map(s => {
                const updated = s.feeUpdatedAt?.toDate ? s.feeUpdatedAt.toDate().getTime() : (s.updatedAt?.toDate ? s.updatedAt.toDate().getTime() : 0);
                const diff = now - updated;
                return {
                    studentId: s.id,
                    studentName: s.studentName,
                    registrationNumber: s.registrationNumber,
                    department: s.department,
                    semester: s.semester,
                    challanNumber: s.challanNumber || '-',
                    amount: HOSTEL_FEE_AMOUNT,
                    daysOverdue: Math.floor(diff / (24*60*60*1000)),
                    overdue: diff > twentyDaysMs
                };
            })
            .filter(x => x.overdue);

        // Auto-cancel allotments for defaulters
        for (const d of defaulters) {
            await cancelHostelAllotment(d.studentId);
        }

        renderDefaultersTable(defaulters);
        
    } catch (error) {
        console.error('Error checking defaulters:', error);
        showMessage(paymentMessage, 'Error checking defaulters. Please try again.', 'red');
    }
};

// Cancel hostel allotment for defaulter
const cancelHostelAllotment = async (studentId) => {
    try {
        const studentRef = doc(db, 'students', studentId);
        const studentDoc = await getDoc(studentRef);

        if (studentDoc.exists()) {
            const studentData = studentDoc.data();
            await updateDoc(studentRef, {
                hostelAllotmentStatus: 'cancelled',
                allotmentCancelledAt: serverTimestamp(),
                allotmentCancelledReason: 'Fee default - 20 days overdue'
            });

            // Log the cancellation
            await setDoc(doc(collection(db, 'logs')), {
                action: 'allotment_cancelled',
                studentId,
                studentName: studentData.studentName,
                reason: 'Fee default - 20 days overdue',
                timestamp: serverTimestamp(),
                username: currentUser?.username || 'system'
            });
        }
    } catch (error) {
        console.error('Error cancelling hostel allotment:', error);
    }
};

// Render defaulters table
const renderDefaultersTable = (defaulters) => {
    defaultersTableBody.innerHTML = '';
    
    if (defaulters.length === 0) {
        defaultersTableBody.innerHTML = '<tr><td colspan="8" class="text-center">No defaulters found.</td></tr>';
        return;
    }
    
    defaulters.forEach(defaulter => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${defaulter.studentName || ''}</td>
            <td>${defaulter.registrationNumber || ''}</td>
            <td>${defaulter.department || ''}</td>
            <td>${defaulter.semester || ''}</td>
            <td>${defaulter.challanNumber || ''}</td>
            <td>PKR ${defaulter.amount || 0}</td>
            <td>${defaulter.daysOverdue || 0} days</td>
            <td><span class="status cancelled">Unpaid</span></td>
        `;
        defaultersTableBody.appendChild(row);
    });
};

// Render challans table
const renderChallansTable = (challans) => {
    challansTableBody.innerHTML = '';
    
    if (challans.length === 0) {
        challansTableBody.innerHTML = '<tr><td colspan="8" class="text-center">No challans found.</td></tr>';
        return;
    }
    
    challans.forEach(challan => {
        const dueDate = challan.dueDate ? challan.dueDate.toDate().toLocaleDateString() : 'N/A';
        const status = getChallanStatus(challan);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${challan.studentName || ''}</td>
            <td>${challan.registrationNumber || ''}</td>
            <td>${challan.department || ''}</td>
            <td>${challan.semester || ''}</td>
            <td>${challan.challanNumber || ''}</td>
            <td>PKR ${challan.amount || 0}</td>
            <td>${dueDate}</td>
            <td><span class="status ${status.toLowerCase()}">${status}</span></td>
        `;
        challansTableBody.appendChild(row);
    });
};

// Get challan status
const getChallanStatus = (challan) => {
    if (challan.status === 'paid') return 'Paid';
    
    const currentDate = new Date();
    const dueDate = challan.dueDate ? challan.dueDate.toDate() : new Date();
    const daysOverdue = Math.floor((currentDate - dueDate) / (1000 * 60 * 60 * 24));
    
    if (daysOverdue > 20) return 'Cancelled';
    if (daysOverdue > 0) return 'Overdue';
    return 'Pending';
};

// Update student fee status
const updateStudentFeeStatus = async (studentId, status, challanNumber = '', semester = null) => {
    try {
        const studentRef = doc(db, 'students', studentId);
        // Build semester fee map field name
        let patch = {
            hostelFee: status,
            challanNumber: challanNumber || '',
            feeUpdatedAt: serverTimestamp()
        };
        if (semester) {
            patch[`feeTable.sem${semester}`] = 'paid';
        }
        await updateDoc(studentRef, patch);
    } catch (error) {
        console.error('Error updating student fee status:', error);
    }
};

// Helper functions
const calculateDueDate = (semester) => {
    const currentDate = new Date();
    const semesterEndDate = new Date(currentDate.getFullYear(), 5 + (parseInt(semester) * 2), 30);
    const dueDate = new Date(semesterEndDate.getTime() + (20 * 24 * 60 * 60 * 1000));
    return dueDate;
};

const generateChallanNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `CH${timestamp}${random}`;
};

// Setup event listeners
const setupEventListeners = () => {
    // Form submissions
    if (paymentForm) paymentForm.addEventListener('submit', markChallanAsPaid);
    
    // Buttons
    if (checkDefaultersBtn) checkDefaultersBtn.addEventListener('click', checkDefaulters);
    
    // Filters
    if (statusFilter) statusFilter.addEventListener('change', (e) => {
        const selectedStatus = e.target.value;
        const filteredChallans = selectedStatus ? 
            allChallans.filter(c => getChallanStatus(c).toLowerCase() === selectedStatus) : 
            allChallans;
        renderChallansTable(filteredChallans);
    });
    
    // Search
    if (searchChallansInput) searchChallansInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredChallans = allChallans.filter(challan =>
            challan.studentName?.toLowerCase().includes(searchTerm) ||
            challan.registrationNumber?.toLowerCase().includes(searchTerm) ||
            challan.challanNumber?.toLowerCase().includes(searchTerm)
        );
        renderChallansTable(filteredChallans);
    });
    
    // Logout
    if (logoutButton) logoutButton.addEventListener('click', () => {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
};
