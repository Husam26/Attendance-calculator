import React, { useState } from 'react';
import { format } from 'date-fns';
import { AttendanceProvider, useAttendance } from './context/AttendanceContext';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import Charts from './pages/Charts';

const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'calendar', label: 'Calendar', icon: '📅' },
    { id: 'charts', label: 'Analytics', icon: '📈' },
];

function Sidebar({ activePage, setActivePage }) {
    const { overallStats, today } = useAttendance();
    const pct = overallStats.percentage;
    const statusColor = pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

    return (
        <aside className="w-64 flex-shrink-0 flex flex-col border-r border-gray-800/60 bg-gray-950/80 backdrop-blur-sm">
            {/* Logo */}
            <div className="px-6 py-5 border-b border-gray-800/60">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400">
                        🎓
                    </div>
                    <div>
                        <p className="font-bold text-white text-sm leading-tight">MedAttend</p>
                        <p className="text-gray-500 text-xs">Attendance Tracker</p>
                    </div>
                </div>
            </div>

            {/* Quick stat */}
            <div className="px-4 py-4 border-b border-gray-800/60">
                <div className="glass-card p-3 glow-brand">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500">Overall Attendance</span>
                        <span
                            className="text-xs font-bold"
                            style={{ color: statusColor }}
                        >
                            {pct >= 70 ? '✓ Safe' : '⚠ Low'}
                        </span>
                    </div>
                    <div className="flex items-end gap-2">
                        <span className="text-2xl font-bold" style={{ color: statusColor }}>{pct}%</span>
                        <span className="text-gray-500 text-xs mb-0.5">{overallStats.attended}/{overallStats.total}</span>
                    </div>
                    <div className="progress-bar mt-2">
                        <div
                            className="progress-fill"
                            style={{ width: `${pct}%`, backgroundColor: statusColor }}
                        />
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {NAV_ITEMS.map((item) => (
                    <button
                        key={item.id}
                        id={`nav-${item.id}`}
                        onClick={() => setActivePage(item.id)}
                        className={`nav-item w-full text-left text-sm ${activePage === item.id ? 'active' : ''}`}
                    >
                        <span className="text-base">{item.icon}</span>
                        <span className="font-medium">{item.label}</span>
                    </button>
                ))}
            </nav>

            {/* Footer */}
            <div className="px-4 py-4 border-t border-gray-800/60">
                <p className="text-xs text-gray-600 text-center">
                    {format(today, 'EEE, MMM d yyyy')}
                </p>
                <p className="text-xs text-gray-700 text-center mt-0.5">
                    Tracking from Jan 1, {today.getFullYear()}
                </p>
            </div>
        </aside>
    );
}

function AppShell() {
    const [activePage, setActivePage] = useState('dashboard');

    const renderPage = () => {
        switch (activePage) {
            case 'dashboard': return <Dashboard />;
            case 'calendar': return <Calendar />;
            case 'charts': return <Charts />;
            default: return <Dashboard />;
        }
    };

    return (
        <div className="flex h-screen overflow-hidden bg-gray-950">
            {/* Sidebar */}
            <Sidebar activePage={activePage} setActivePage={setActivePage} />

            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
                <div className="max-w-5xl mx-auto px-6 py-8">
                    {renderPage()}
                </div>
            </main>
        </div>
    );
}

export default function App() {
    return (
        <AttendanceProvider>
            <AppShell />
        </AttendanceProvider>
    );
}
