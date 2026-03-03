import React, { useState } from 'react';
import DynamicCrud from './components/DynamicCrud';
import './components/Dashboard.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('students');
  
  // Mock login state. In a real app, this is controlled by a JWT token from Django.
  const [isAdmin, setIsAdmin] = useState(false);

  // Configuration for your 4 endpoints
  const endpoints: any = {
    students: {
      title: "Students",
      url: "http://127.0.0.1:8000/api/students/",
      fields: [
        { name: 'student_name', placeholder: 'Student Name', type: 'text' },
        { name: 'email', placeholder: 'Email', type: 'email' }
      ]
    },
    teachers: {
      title: "Teachers",
      url: "http://127.0.0.1:8000/api/teachers/",
      fields: [
        { name: 'teacher_name', placeholder: 'Teacher Name', type: 'text' },
        { name: 'department', placeholder: 'Department', type: 'text' }
      ]
    },
    courses: {
      title: "Courses",
      url: "http://127.0.0.1:8000/api/courses/",
      fields: [
        { name: 'course_name', placeholder: 'Course Name', type: 'text' },
        { name: 'units', placeholder: 'Units', type: 'number' },
        { name: 'teacher', placeholder: 'Teacher ID (Number)', type: 'number' } // ForeignKey
      ]
    },
    enrollments: {
      title: "Enrollments",
      url: "http://127.0.0.1:8000/api/enrollments/",
      fields: [
        { name: 'student', placeholder: 'Student ID (Number)', type: 'number' }, // ForeignKey
        { name: 'course', placeholder: 'Course ID (Number)', type: 'number' },   // ForeignKey
        { name: 'semester', placeholder: 'Semester (e.g., Fall 2026)', type: 'text' },
        { name: 'grade', placeholder: 'Grade (e.g., A)', type: 'text' }
      ]
    }
  };

  const currentConfig = endpoints[activeTab];

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <nav className="sidebar">
        <h2>School API</h2>
        {Object.keys(endpoints).map(key => (
          <button 
            key={key}
            className={`nav-btn ${activeTab === key ? 'active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            {endpoints[key].title}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <div className="top-bar">
          <button 
            className={`admin-toggle ${isAdmin ? 'active' : ''}`}
            onClick={() => setIsAdmin(!isAdmin)}
          >
            {isAdmin ? '🟢 Logged in as Admin' : '🔴 View Only Mode (Click to become Admin)'}
          </button>
        </div>

        {/* Render the selected CRUD table */}
        <DynamicCrud 
          title={currentConfig.title}
          endpoint={currentConfig.url}
          fields={currentConfig.fields}
          isAdmin={isAdmin}
        />
      </main>
    </div>
  );
}