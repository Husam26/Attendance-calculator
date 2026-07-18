import React, { useState } from 'react';
import { format } from 'date-fns';
import { AttendanceProvider, useAttendance } from './context/AttendanceContext';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import Charts from './pages/Charts';
import ParticleBackground from './components/ParticleBackground';
import { playClick, getMuted, setMuted } from './utils/audioSynth';

const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'calendar', label: 'Calendar', icon: '📅' },
    { id: 'charts', label: 'Analytics', icon: '📈' },
];

// ── Sidebar (desktop) ──────────────────────────────────────────────────────
function Sidebar({ activePage, setActivePage }) {
    const { overallStats, today } = useAttendance();
    const pct = overallStats.percentage;
    const statusColor = pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

    return (
        <aside className="hidden md:flex w-60 lg:w-64 flex-shrink-0 flex-col border-r border-gray-800/60 bg-gray-950/80 backdrop-blur-sm">
            {/* Logo */}
            <div className="px-5 py-5 border-b border-gray-800/60">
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
                        <span className="text-xs font-bold" style={{ color: statusColor }}>
                            {pct >= 70 ? '✓ Safe' : '⚠ Low'}
                        </span>
                    </div>
                    <div className="flex items-end gap-2">
                        <span className="text-2xl font-bold" style={{ color: statusColor }}>{pct}%</span>
                        <span className="text-gray-500 text-xs mb-0.5">{overallStats.attended}/{overallStats.total}</span>
                    </div>
                    <div className="progress-bar mt-2">
                        <div className="progress-fill" style={{ width: `${pct}%`, backgroundColor: statusColor }} />
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {NAV_ITEMS.map((item) => (
                    <button
                        key={item.id}
                        id={`nav-${item.id}`}
                        onClick={() => {
                            setActivePage(item.id);
                            playClick();
                        }}
                        className={`nav-item w-full text-left text-sm ${activePage === item.id ? 'active' : ''}`}
                    >
                        <span className="text-base">{item.icon}</span>
                        <span className="font-medium">{item.label}</span>
                    </button>
                ))}
            </nav>

            {/* Mute controller */}
            <div className="px-4 py-2 border-t border-gray-800/40">
                <MuteButton />
            </div>

            {/* Footer */}
            <div className="px-4 py-4 border-t border-gray-800/60">
                <p className="text-xs text-gray-600 text-center">{format(today, 'EEE, MMM d yyyy')}</p>
                <p className="text-xs text-gray-700 text-center mt-0.5">Tracking from Jan 1, {today.getFullYear()}</p>
            </div>
        </aside>
    );
}

// ── Mobile drawer ──────────────────────────────────────────────────────────
function MobileDrawer({ open, onClose, activePage, setActivePage }) {
    const { overallStats } = useAttendance();
    const pct = overallStats.percentage;
    const statusColor = pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

    const handleNav = (id) => {
        setActivePage(id);
        playClick();
        onClose();
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            />
            {/* Drawer panel */}
            <div
                className={`fixed top-0 left-0 h-full w-72 z-50 bg-gray-950 border-r border-gray-800 flex flex-col transition-transform duration-300 md:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
            >
                {/* Header */}
                <div className="px-5 py-5 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">🎓</div>
                        <div>
                            <p className="font-bold text-white text-sm">MedAttend</p>
                            <p className="text-gray-500 text-xs">Attendance Tracker</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white p-1 rounded-lg transition-colors text-xl leading-none">✕</button>
                </div>

                {/* Stat */}
                <div className="px-4 py-4 border-b border-gray-800">
                    <div className="glass-card p-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500">Overall Attendance</span>
                            <span className="text-xs font-bold" style={{ color: statusColor }}>{pct >= 70 ? '✓ Safe' : '⚠ Low'}</span>
                        </div>
                        <div className="flex items-end gap-2">
                            <span className="text-2xl font-bold" style={{ color: statusColor }}>{pct}%</span>
                            <span className="text-gray-500 text-xs mb-0.5">{overallStats.attended}/{overallStats.total}</span>
                        </div>
                        <div className="progress-bar mt-2">
                            <div className="progress-fill" style={{ width: `${pct}%`, backgroundColor: statusColor }} />
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => handleNav(item.id)}
                            className={`nav-item w-full text-left text-sm ${activePage === item.id ? 'active' : ''}`}
                        >
                            <span className="text-base">{item.icon}</span>
                            <span className="font-medium">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="px-4 py-4 border-t border-gray-800/40">
                    <MuteButton />
                </div>
            </div>
        </>
    );
}

// ── Mobile top bar ─────────────────────────────────────────────────────────
function MobileTopBar({ onMenuOpen, activePage }) {
    const { overallStats } = useAttendance();
    const pct = overallStats.percentage;
    const statusColor = pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
    const currentNav = NAV_ITEMS.find((n) => n.id === activePage);

    return (
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-gray-950/95 backdrop-blur-sm border-b border-gray-800/60 sticky top-0 z-30">
            <button
                id="hamburger-btn"
                onClick={() => {
                    onMenuOpen();
                    playClick();
                }}
                className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 transition-all"
            >
                ☰
            </button>
            <div className="flex items-center gap-2">
                <span className="text-base">{currentNav?.icon}</span>
                <span className="font-semibold text-white text-sm">{currentNav?.label}</span>
            </div>
            <div className="flex items-center gap-2">
                <MuteButton />
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border" style={{ borderColor: statusColor + '50', backgroundColor: statusColor + '15' }}>
                    <span className="text-xs font-bold" style={{ color: statusColor }}>{pct}%</span>
                </div>
            </div>
        </header>
    );
}

// ── Mobile bottom tab bar ──────────────────────────────────────────────────
function BottomNav({ activePage, setActivePage }) {
    return (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-gray-950/95 backdrop-blur-sm border-t border-gray-800/60 flex">
            {NAV_ITEMS.map((item) => {
                const isActive = activePage === item.id;
                return (
                    <button
                        key={item.id}
                        id={`bottom-nav-${item.id}`}
                        onClick={() => {
                            setActivePage(item.id);
                            playClick();
                        }}
                        className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-all ${isActive ? 'text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <span className="text-xl leading-none">{item.icon}</span>
                        <span className="text-[10px] font-medium">{item.label}</span>
                        {isActive && <span className="absolute bottom-0 w-8 h-0.5 bg-brand-400 rounded-full" />}
                    </button>
                );
            })}
        </nav>
    );
}

// ── Mute Button Component ──────────────────────────────────────────────────
function MuteButton() {
    const [muted, setMutedState] = useState(getMuted());

    const toggle = () => {
        const next = !muted;
        setMutedState(next);
        setMuted(next);
        if (!next) {
            playClick();
        }
    };

    return (
        <button
            onClick={toggle}
            className="flex items-center justify-center w-9 h-9 rounded-xl border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white hover:border-slate-700 transition-all active:scale-95"
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
        >
            {muted ? '🔇' : '🔊'}
        </button>
    );
}

// ── Shell ──────────────────────────────────────────────────────────────────
function AppShell() {
    const [activePage, setActivePage] = useState('dashboard');
    const [drawerOpen, setDrawerOpen] = useState(false);

    const renderPage = () => {
        switch (activePage) {
            case 'dashboard': return <Dashboard />;
            case 'calendar': return <Calendar />;
            case 'charts': return <Charts />;
            default: return <Dashboard />;
        }
    };

    return (
        <div className="flex h-screen overflow-hidden bg-slate-950 relative">
            {/* Interactive Particle canvas behind content */}
            <ParticleBackground />

            {/* Desktop sidebar */}
            <Sidebar activePage={activePage} setActivePage={setActivePage} />

            {/* Mobile drawer */}
            <MobileDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                activePage={activePage}
                setActivePage={setActivePage}
            />

            {/* Right side: top bar + content */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
                {/* Mobile top bar */}
                <MobileTopBar onMenuOpen={() => setDrawerOpen(true)} activePage={activePage} />

                {/* Main scrollable content */}
                <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 md:py-8">
                        {renderPage()}
                    </div>
                </main>
            </div>

            {/* Mobile bottom nav */}
            <BottomNav activePage={activePage} setActivePage={setActivePage} />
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
