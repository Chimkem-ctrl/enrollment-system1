import React, { useState, useCallback } from 'react';
import DynamicCrud from './components/DynamicCrud';

// ─── Endpoint Configuration ───────────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

interface FieldConfig {
  name: string;
  placeholder: string;
  type: string;
}

interface EndpointConfig {
  title: string;
  icon: string;
  url: string;
  fields: FieldConfig[];
}

const ENDPOINTS: Record<string, EndpointConfig> = {
  students: {
    title: 'Students',
    icon: '🎓',
    url: `${BASE_URL}/api/students/`,
    fields: [
      { name: 'student_name', placeholder: 'Student Name', type: 'text' },
      { name: 'email', placeholder: 'Email Address', type: 'email' },
    ],
  },
  teachers: {
    title: 'Teachers',
    icon: '👨‍🏫',
    url: `${BASE_URL}/api/teachers/`,
    fields: [
      { name: 'teacher_name', placeholder: 'Teacher Name', type: 'text' },
      { name: 'department', placeholder: 'Department', type: 'text' },
    ],
  },
  courses: {
    title: 'Courses',
    icon: '📚',
    url: `${BASE_URL}/api/courses/`,
    fields: [
      { name: 'course_name', placeholder: 'Course Name', type: 'text' },
      { name: 'units', placeholder: 'Units', type: 'number' },
      { name: 'teacher', placeholder: 'Teacher ID', type: 'number' },
    ],
  },
  enrollments: {
    title: 'Enrollments',
    icon: '📋',
    url: `${BASE_URL}/api/enrollments/`,
    fields: [
      { name: 'student', placeholder: 'Student ID', type: 'number' },
      { name: 'course', placeholder: 'Course ID', type: 'number' },
      { name: 'semester', placeholder: 'Semester', type: 'text' },
      { name: 'grade', placeholder: 'Grade', type: 'text' },
    ],
  },
};

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<string>('students');
  // NOTE: Replace this with real JWT-based auth (e.g. useContext(AuthContext))
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  const currentConfig = ENDPOINTS[activeTab];

  const handleTabChange = useCallback((key: string) => {
    setActiveTab(key);
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-950 font-['Geist',_'Inter',_sans-serif] text-slate-100">
      {/* ── Sidebar ── */}
      <aside
        className={`
          flex flex-col border-r border-slate-800 bg-slate-900
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-64' : 'w-16'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold">
            S
          </div>
          {sidebarOpen && (
            <span className="truncate text-sm font-semibold tracking-wide text-slate-100">
              SCHOOL NI GRINO
            </span>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto text-slate-400 hover:text-slate-100 transition-colors"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7M18 19l-7-7 7-7" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M6 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex flex-col gap-1 p-3">
          {Object.entries(ENDPOINTS).map(([key, config]) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => handleTabChange(key)}
                className={`
                  flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm
                  transition-all duration-150
                  ${isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }
                `}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="shrink-0 text-base">{config.icon}</span>
                {sidebarOpen && (
                  <span className="truncate font-medium">{config.title}</span>
                )}
                {sidebarOpen && isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-300" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom: Role badge */}
        <div className="mt-auto border-t border-slate-800 p-3">
          <div
            className={`
              flex items-center gap-3 rounded-lg px-3 py-2.5
              ${isAdmin ? 'bg-emerald-950/60' : 'bg-slate-800/60'}
            `}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${isAdmin ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {sidebarOpen && (
              <span className={`truncate text-xs font-medium ${isAdmin ? 'text-emerald-400' : 'text-slate-500'}`}>
                {isAdmin ? 'Admin' : 'View Only'}
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
              Dashboard
            </p>
            <h1 className="text-lg font-semibold text-slate-100">
              {currentConfig.icon} {currentConfig.title}
            </h1>
          </div>

          {/* Admin toggle — replace with real auth in production */}
          <button
            onClick={() => setIsAdmin(!isAdmin)}
            className={`
              flex items-center gap-2.5 rounded-lg border px-4 py-2 text-sm font-medium
              transition-all duration-200
              ${isAdmin
                ? 'border-emerald-700 bg-emerald-950/60 text-emerald-400 hover:bg-emerald-900/60'
                : 'border-slate-700 bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }
            `}
            aria-pressed={isAdmin}
          >
            <span className={`h-2 w-2 rounded-full ${isAdmin ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {isAdmin ? 'Admin Mode' : 'View Only'}
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          <DynamicCrud
            key={activeTab}
            title={currentConfig.title}
            endpoint={currentConfig.url}
            fields={currentConfig.fields}
            isAdmin={isAdmin}
          />
        </div>
      </main>
    </div>
  );
}