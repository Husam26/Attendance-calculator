import React, { useState, useMemo } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS, THRESHOLD } from '../data/subjects';
import { addDays } from 'date-fns';
import { getSubjectsForDay, toDateKey } from '../utils/attendanceUtils';
import { playTimeTravel } from '../utils/audioSynth';
import SwipeCards from '../components/SwipeCards';
import LiquidGauge from '../components/LiquidGauge';

// Progress bar for subject
function SubjectBar({ subject, stats, needed }) {
    const pct = stats.percentage;
    const isSafe = pct >= THRESHOLD;
    const barColor = isSafe ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-lg">{subject.icon}</span>
                    <span className="font-medium text-gray-200 text-sm">{subject.name}</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-sm" style={{ color: barColor }}>{pct}%</span>
                    {isSafe ? (
                        <span className="badge-safe">✓ Safe</span>
                    ) : (
                        <span className="badge-warning">⚠ Low</span>
                    )}
                </div>
            </div>
            <div className="progress-bar">
                <div
                    className="progress-fill"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
                <span>{stats.attended}/{stats.total} classes</span>
                {!isSafe && needed > 0 && (
                    <span className="text-amber-400">Need {needed} more to reach {THRESHOLD}%</span>
                )}
                {isSafe && (
                    <span className="text-emerald-400">Above threshold ✓</span>
                )}
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { overallStats: realOverallStats, subjectStats: realSubjectStats, classesNeeded: realClassesNeeded, today, attendance } = useAttendance();

    const [simDays, setSimDays] = useState(0);
    const [simMode, setSimMode] = useState('attend'); // 'attend' or 'bunk'

    const showSwipeCards = useMemo(() => {
        const key = toDateKey(today);
        const subjectsTodayIds = getSubjectsForDay(today);
        const todayAttendance = attendance[key] || {};
        const unmarked = subjectsTodayIds.filter(id => todayAttendance[id] === undefined);
        return unmarked.length > 0;
    }, [today, attendance]);

    // Compute simulated data
    const simulatedData = useMemo(() => {
        if (simDays === 0) {
            return {
                overallStats: realOverallStats,
                subjectStats: realSubjectStats,
                classesNeeded: realClassesNeeded,
                isSimulating: false
            };
        }

        // Deep copy original stats to simulate modifications
        const simSubjectStats = {};
        SUBJECTS.forEach(sub => {
            simSubjectStats[sub.id] = { ...realSubjectStats[sub.id] };
        });

        // Simulate next X days starting from tomorrow
        for (let i = 1; i <= simDays; i++) {
            const futureDate = addDays(new Date(), i);
            const subjectsOnDay = getSubjectsForDay(futureDate);

            subjectsOnDay.forEach(subId => {
                if (simSubjectStats[subId]) {
                    simSubjectStats[subId].total += 1;
                    if (simMode === 'attend') {
                        simSubjectStats[subId].attended += 1;
                    }
                    // Recalculate percentage
                    const { attended, total } = simSubjectStats[subId];
                    simSubjectStats[subId].percentage = total === 0 ? 0 : Math.round((attended / total) * 100);
                }
            });
        }

        // Recalculate overall stats
        let totalClasses = 0;
        let attendedClasses = 0;
        SUBJECTS.forEach(sub => {
            totalClasses += simSubjectStats[sub.id].total;
            attendedClasses += simSubjectStats[sub.id].attended;
        });

        const overallPercentage = totalClasses === 0 ? 0 : Math.round((attendedClasses / totalClasses) * 100);

        // Recalculate classes needed based on simulated stats
        const simClassesNeeded = {};
        SUBJECTS.forEach(sub => {
            const { attended, total } = simSubjectStats[sub.id];
            const pct = total === 0 ? 0 : (attended / total) * 100;
            if (pct >= THRESHOLD) {
                simClassesNeeded[sub.id] = -1;
            } else {
                const t = THRESHOLD / 100;
                const needed = Math.ceil((t * total - attended) / (1 - t));
                simClassesNeeded[sub.id] = Math.max(0, needed);
            }
        });

        return {
            overallStats: {
                total: totalClasses,
                attended: attendedClasses,
                percentage: overallPercentage
            },
            subjectStats: simSubjectStats,
            classesNeeded: simClassesNeeded,
            isSimulating: true
        };
    }, [simDays, simMode, realOverallStats, realSubjectStats, realClassesNeeded]);

    const { overallStats, subjectStats, classesNeeded, isSimulating } = simulatedData;

    const safeCount = SUBJECTS.filter(
        (s) => subjectStats[s.id].percentage >= THRESHOLD
    ).length;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                    <p className="text-gray-400 text-sm mt-1">Overview of your attendance across all subjects</p>
                </div>
                {isSimulating && (
                    <div className="bg-purple-500/10 border border-purple-500/30 px-4 py-2 rounded-xl flex items-center gap-2.5 shadow-[0_0_15px_rgba(168,85,247,0.1)]">
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-ping" />
                        <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Holographic Timeline Active</span>
                    </div>
                )}
            </div>

            {/* Top cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className={showSwipeCards ? "md:col-span-2" : "md:col-span-3"}>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 h-full">
                        {[
                            { label: isSimulating ? 'SIM Overall %' : 'Overall %', value: `${overallStats.percentage}%`, sub: `${overallStats.attended}/${overallStats.total} classes`, color: overallStats.percentage >= THRESHOLD ? 'text-emerald-400' : 'text-amber-400' },
                            { label: isSimulating ? 'SIM Safe Subjects' : 'Safe Subjects', value: `${safeCount}/4`, sub: `Above ${THRESHOLD}%`, color: safeCount === 4 ? 'text-emerald-400' : 'text-amber-400' },
                            { label: isSimulating ? 'SIM Attended' : 'Attended', value: overallStats.attended, sub: 'Total classes', color: 'text-brand-400' },
                            { label: isSimulating ? 'SIM Total Classes' : 'Total Classes', value: overallStats.total, sub: 'Timetable schedule', color: 'text-gray-300' },
                        ].map((card) => (
                            <div key={card.label} className={`stat-card flex flex-col justify-center border-transition ${isSimulating ? 'border-purple-500/20 bg-purple-950/5' : ''}`}>
                                <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider truncate">{card.label}</p>
                                <p className={`text-xl sm:text-2xl font-black mt-1 ${card.color}`}>{card.value}</p>
                                <p className="text-gray-500 text-xs mt-1 leading-tight">{card.sub}</p>
                            </div>
                        ))}
                    </div>
                </div>
                {showSwipeCards && (
                    <div className="md:col-span-1">
                        <SwipeCards />
                    </div>
                )}
            </div>

            {/* Simulation Control HUD */}
            <div className={`glass-card p-5 relative overflow-hidden border-transition ${isSimulating ? 'shadow-[0_0_25px_rgba(168,85,247,0.15)] border-purple-500/40 bg-purple-950/5' : ''}`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                            🔮 Time Traveler Simulator
                            {isSimulating && (
                                <span className="animate-pulse bg-purple-500/20 text-purple-400 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-purple-500/30">
                                    Simulating Future
                                </span>
                            )}
                        </h2>
                        <p className="text-[11px] text-slate-500 mt-1">
                            Drag the timeline slider to predict how attending or bunking future classes will affect your attendance status.
                        </p>
                    </div>
                    
                    {isSimulating && (
                        <button
                            onClick={() => {
                                setSimDays(0);
                                playTimeTravel();
                            }}
                            className="text-[10px] font-bold text-purple-400 border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5 rounded-lg hover:bg-purple-500/20 active:scale-95 transition-all w-fit"
                        >
                            Reset Timeline ↺
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-5 pt-5 border-t border-slate-800/40">
                    <div className="md:col-span-2 flex flex-col justify-center">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
                            <span>TIMELINE DEPTH</span>
                            <span className="text-purple-400 font-black tracking-wider">+{simDays} DAYS</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="30"
                            value={simDays}
                            onChange={(e) => {
                                setSimDays(parseInt(e.target.value));
                                if (parseInt(e.target.value) % 5 === 0) playTimeTravel();
                            }}
                            className="w-full accent-purple-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] font-bold text-slate-600 mt-2">
                            <span>TODAY</span>
                            <span>+10 DAYS</span>
                            <span>+20 DAYS</span>
                            <span>+30 DAYS</span>
                        </div>
                    </div>

                    <div className="flex flex-col justify-center">
                        <span className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider">SIMULATED SCENARIO</span>
                        <div className="flex gap-2 p-1 rounded-xl bg-slate-950/80 border border-slate-850">
                            <button
                                onClick={() => {
                                    setSimMode('attend');
                                    playTimeTravel();
                                }}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${simMode === 'attend' ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-550/20' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                Attend All
                            </button>
                            <button
                                onClick={() => {
                                    setSimMode('bunk');
                                    playTimeTravel();
                                }}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${simMode === 'bunk' ? 'bg-red-500/10 text-red-450 border border-red-550/20' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                Bunk All
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Gauge + Subject bars */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Gauge */}
                <div className={`glass-card p-6 flex flex-col items-center justify-center border-transition ${isSimulating ? 'border-purple-500/20 bg-purple-950/5 shadow-[0_0_20px_rgba(168,85,247,0.05)]' : ''}`}>
                    <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4 w-full text-left">Overall Status</h2>
                    <div className="flex flex-col items-center justify-center gap-4 flex-1">
                        <LiquidGauge percentage={overallStats.percentage} />
                        <div className="flex gap-4 text-xs mt-2">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                <span className="text-gray-400">≥{THRESHOLD}% Safe</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                <span className="text-gray-400">&lt;{THRESHOLD}% Warning</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Subject bars */}
                <div className={`glass-card p-6 border-transition ${isSimulating ? 'border-purple-500/20 bg-purple-950/5' : ''}`}>
                    <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Subject Breakdown</h2>
                    <div className="space-y-5">
                        {SUBJECTS.map((sub) => (
                            <SubjectBar
                                key={sub.id}
                                subject={sub}
                                stats={subjectStats[sub.id]}
                                needed={classesNeeded[sub.id]}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Prediction panel */}
            <div className={`glass-card p-6 bg-gradient-to-r from-gray-900/80 to-gray-900/40 border-transition ${isSimulating ? 'border-purple-500/20 bg-purple-950/5' : ''}`}>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
                    📈 Attendance Prediction — Classes Needed to Reach {THRESHOLD}%
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {SUBJECTS.map((sub) => {
                        const needed = classesNeeded[sub.id];
                        const isSafe = needed === -1;
                        return (
                            <div
                                key={sub.id}
                                className="rounded-xl p-4 border transition-all duration-200"
                                style={{
                                    backgroundColor: sub.bgColor,
                                    borderColor: isSafe ? '#10b981' + '40' : sub.color + '40',
                                }}
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    <span>{sub.icon}</span>
                                    <span className="text-xs font-semibold text-gray-300">{sub.name}</span>
                                </div>
                                {isSafe ? (
                                    <div>
                                        <p className="text-emerald-400 font-bold text-lg">Safe ✓</p>
                                        <p className="text-gray-500 text-xs">Above {THRESHOLD}%</p>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="font-bold text-xl" style={{ color: sub.color }}>{needed}</p>
                                        <p className="text-gray-500 text-xs">classes needed</p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
