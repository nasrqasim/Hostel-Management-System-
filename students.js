// Import necessary Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

// DOM elements
const welcomeMessage = document.getElementById('welcomeMessage');
const logoutButton = document.getElementById('logoutButton');
const studentForm = document.getElementById('studentForm');
const studentNameInput = document.getElementById('studentName');
const fatherNameInput = document.getElementById('fatherName');
const registrationNumberInput = document.getElementById('registrationNumber');
const degreeInput = document.getElementById('degree');
const departmentInput = document.getElementById('department');
const semesterInput = document.getElementById('semester');
const districtInput = document.getElementById('district');
const assignedHostelSelect = document.getElementById('assignedHostel');
const roomNumberInput = document.getElementById('roomNumber');
const hostelFeeInput = document.getElementById('hostelFee');
const addStudentBtn = document.getElementById('addStudentBtn');
const updateStudentBtn = document.getElementById('updateStudentBtn');
const studentMessage = document.getElementById('studentMessage');
const studentsTableBody = document.getElementById('studentsTableBody');
const hostelFilterSelect = document.getElementById('hostelFilter');
const searchStudentsInput = document.getElementById('searchStudentsInput');

// Global state variables
let currentEditingStudent = null;
let allStudents = [];
let allHostels = [];
let currentUser = null;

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

// Function to display messages to the user
const showMessage = (message, color) => {
    studentMessage.textContent = message;
    studentMessage.style.color = color;
    setTimeout(() => {
        studentMessage.textContent = '';
    }, 3000);
};

// Function to log actions to the 'logs' collection
const logActivity = async (action, details) => {
    try {
        const logsRef = collection(db, 'logs');
        await setDoc(doc(logsRef), {
            userId: currentUser.uid,
            username: currentUser.username,
            action,
            details,
            timestamp: serverTimestamp()
        });
    } catch (error) {
        console.error("Error logging activity:", error);
    }
};

// Initialize the page
const initializePage = () => {
    // Load hostels for dropdown
    loadHostels();
    
    // Load students
    loadStudents();
    
    // Set up event listeners
    setupEventListeners();
};

// Load hostels from Firebase
const loadHostels = () => {
    const hostelsRef = collection(db, 'hostels');
    onSnapshot(hostelsRef, (snapshot) => {
        allHostels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Fallback default hostels if none exist yet
        if (allHostels.length === 0) {
            allHostels = [
                { name: 'Armabel' },
                { name: 'Magsi' },
                { name: 'Girls Hostel' },
                { name: 'Porali' },
                { name: 'Hingol' }
            ];
        }
        
        // Populate hostel dropdowns
        populateHostelDropdowns();
    }, (error) => {
        console.error("Error loading hostels:", error);
        // Populate with defaults on error
        allHostels = [
            { name: 'Armabel' },
            { name: 'Magsi' },
            { name: 'Girls Hostel' },
            { name: 'Porali' },
            { name: 'Hingol' }
        ];
        populateHostelDropdowns();
    });
};

// Populate hostel dropdowns
const populateHostelDropdowns = () => {
    // Populate assigned hostel dropdown
    assignedHostelSelect.innerHTML = '<option value="">Select Hostel</option>';
    allHostels.forEach(hostel => {
        const option = document.createElement('option');
        const name = hostel.name || hostel.hostelName;
        option.value = name;
        option.textContent = name;
        assignedHostelSelect.appendChild(option);
    });
    
    // Populate filter dropdown
    hostelFilterSelect.innerHTML = '<option value="">All Hostels</option>';
    allHostels.forEach(hostel => {
        const option = document.createElement('option');
        const name = hostel.name || hostel.hostelName;
        option.value = name;
        option.textContent = name;
        hostelFilterSelect.appendChild(option);
    });
};

// Load students from Firebase
const loadStudents = () => {
    const studentsRef = collection(db, 'students');
    onSnapshot(studentsRef, (snapshot) => {
        allStudents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderStudents(allStudents);
    }, (error) => {
        console.error("Error loading students:", error);
        showMessage("Error loading students", "red");
    });
};

// Render students in the table
const renderStudents = (students) => {
    studentsTableBody.innerHTML = '';
    
    if (students.length === 0) {
        studentsTableBody.innerHTML = '<tr><td colspan="10" class="text-center">No students found.</td></tr>';
        return;
    }
    
    students.forEach(student => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${student.studentName || ''}</td>
            <td>${student.registrationNumber || ''}</td>
            <td>${student.fatherName || ''}</td>
            <td>${student.degree || ''}</td>
            <td>${student.department || ''}</td>
            <td>${student.semester || ''}</td>
            <td>${student.district || ''}</td>
            <td>${student.assignedHostel || ''}</td>
            <td>${student.roomNumber || ''}</td>
            <td><span class="fee-status ${student.hostelFee || 'pending'}">${student.hostelFee || 'pending'}</span></td>
            <td>
                <button class="edit-btn" data-id="${student.id}">Edit</button>
                <button class="delete-btn" data-id="${student.id}">Delete</button>
            </td>
        `;
        studentsTableBody.appendChild(row);
        
        // Add event listeners
        row.querySelector('.edit-btn').addEventListener('click', () => editStudent(student));
        row.querySelector('.delete-btn').addEventListener('click', () => deleteStudent(student.id, student.studentName));
    });
};

// Handle form submission
const handleFormSubmit = async (e) => {
    e.preventDefault();
    
    const studentData = {
        studentName: studentNameInput.value.trim(),
        fatherName: fatherNameInput.value.trim(),
        registrationNumber: registrationNumberInput.value.trim(),
        degree: degreeInput.value,
        department: departmentInput.value,
        semester: semesterInput.value,
        district: districtInput.value.trim(),
        assignedHostel: assignedHostelSelect.value,
        roomNumber: roomNumberInput.value.trim(),
        hostelFee: hostelFeeInput.value,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    };
    
    // Validate required fields
    if (Object.values(studentData).some(val => val === '' && val !== challanNumber)) {
        showMessage('Please fill in all required fields.', 'red');
        return;
    }
    
    try {
        const studentsRef = collection(db, 'students');
        const assignedHostel = studentData.assignedHostel;
        const slug = (assignedHostel || '').toLowerCase().replace(/\s+/g, '_');
        const hostelStudentsRef = slug ? collection(db, `students_${slug}`) : null;
        
        if (currentEditingStudent) {
            // Update existing student
            const studentDocRef = doc(studentsRef, currentEditingStudent.id);
            await setDoc(studentDocRef, { ...studentData, updatedAt: serverTimestamp() });
            if (hostelStudentsRef) {
                // Mirror into per-hostel collection using same id
                await setDoc(doc(hostelStudentsRef, currentEditingStudent.id), { ...studentData, updatedAt: serverTimestamp() });
            }
            showMessage('Student updated successfully!', 'green');
            logActivity('Student Updated', `Student ${studentData.studentName} updated.`);
            currentEditingStudent = null;
            addStudentBtn.style.display = 'block';
            updateStudentBtn.style.display = 'none';
        } else {
            // Add new student
            const newDocRef = doc(studentsRef);
            await setDoc(newDocRef, studentData);
            if (hostelStudentsRef) {
                await setDoc(doc(hostelStudentsRef, newDocRef.id), studentData);
            }
            showMessage('Student added successfully!', 'green');
            logActivity('Student Added', `Student ${studentData.studentName} added.`);
        }
        
        // Reset form
        studentForm.reset();
        
    } catch (error) {
        console.error("Error adding/updating student:", error);
        showMessage('Failed to add/update student. Please try again.', 'red');
    }
};

// Edit student
const editStudent = (student) => {
    currentEditingStudent = student;
    
    // Populate form fields
    studentNameInput.value = student.studentName || '';
    fatherNameInput.value = student.fatherName || '';
    registrationNumberInput.value = student.registrationNumber || '';
    degreeInput.value = student.degree || '';
    departmentInput.value = student.department || '';
    semesterInput.value = student.semester || '';
    districtInput.value = student.district || '';
    assignedHostelSelect.value = student.assignedHostel || '';
    roomNumberInput.value = student.roomNumber || '';
    hostelFeeInput.value = student.hostelFee || 'pending';
    
    // Show update button, hide add button
    addStudentBtn.style.display = 'none';
    updateStudentBtn.style.display = 'block';
    
    showMessage('Editing student...', 'blue');
};

// Delete student
const deleteStudent = async (studentId, studentName) => {
    const confirmation = window.confirm(`Are you sure you want to delete ${studentName}?`);
    if (!confirmation) return;
    
    try {
        const studentsRef = collection(db, 'students');
        await deleteDoc(doc(studentsRef, studentId));
        showMessage('Student deleted successfully!', 'green');
        logActivity('Student Deleted', `Student ${studentName} was deleted.`);
    } catch (error) {
        console.error("Error deleting student:", error);
        showMessage('Failed to delete student. Please try again.', 'red');
    }
};

// Setup event listeners
const setupEventListeners = () => {
    // Form submission
    studentForm.addEventListener('submit', handleFormSubmit);
    
    // Update button
    updateStudentBtn.addEventListener('click', handleFormSubmit);
    
    // Search functionality
    searchStudentsInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredStudents = allStudents.filter(student =>
            Object.values(student).some(val =>
                typeof val === 'string' && val.toLowerCase().includes(searchTerm)
            )
        );
        renderStudents(filteredStudents);
    });
    
    // Filter by hostel
    hostelFilterSelect.addEventListener('change', (e) => {
        const selectedHostel = e.target.value;
        const filteredStudents = selectedHostel
            ? allStudents.filter(s => s.assignedHostel === selectedHostel)
            : allStudents;
        renderStudents(filteredStudents);
    });
    
    // Logout functionality
    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
};
