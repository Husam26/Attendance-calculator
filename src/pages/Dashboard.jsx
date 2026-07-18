import React from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS, THRESHOLD } from '../data/subjects';
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip, PolarAngleAxis } from 'recharts';
import VirtualPet from '../components/VirtualPet';
import SwipeCards from '../components/SwipeCards';
import LiquidGauge from '../components/LiquidGauge';

// Gauge chart is now replaced by LiquidGauge component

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
    const { overallStats, subjectStats, classesNeeded } = useAttendance();

    const safeCount = SUBJECTS.filter(
        (s) => subjectStats[s.id].percentage >= THRESHOLD
    ).length;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-gray-400 text-sm mt-1">Overview of your attendance across all subjects</p>
            </div>

            {/* Top cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="md:col-span-2">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 h-full">
                        {[
                            { label: 'Overall %', value: `${overallStats.percentage}%`, sub: `${overallStats.attended}/${overallStats.total} classes`, color: overallStats.percentage >= THRESHOLD ? 'text-emerald-400' : 'text-amber-400' },
                            { label: 'Safe Subjects', value: `${safeCount}/4`, sub: `Above ${THRESHOLD}%`, color: safeCount === 4 ? 'text-emerald-400' : 'text-amber-400' },
                            { label: 'Attended', value: overallStats.attended, sub: 'Total this year', color: 'text-brand-400' },
                            { label: 'Total Classes', value: overallStats.total, sub: 'Jan 1 → today', color: 'text-gray-300' },
                        ].map((card) => (
                            <div key={card.label} className="stat-card flex flex-col justify-center">
                                <p className="text-gray-500 text-xs font-medium uppercase tracking-wide truncate">{card.label}</p>
                                <p className={`text-xl sm:text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
                                <p className="text-gray-500 text-xs mt-1 leading-tight">{card.sub}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="md:col-span-1">
                    <SwipeCards />
                </div>
            </div>

            {/* Gauge + Subject bars */}

            {/* Gauge + Subject bars */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Gauge and Pet */}
                <div className="glass-card p-6 flex flex-col justify-between">
                    <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Overall Attendance</h2>
                    <div className="flex flex-col md:flex-row items-center gap-6 w-full justify-around flex-1">
                        <div className="flex flex-col items-center gap-4">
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
                        <div className="w-full md:w-1/2 h-full min-h-[220px]">
                            <VirtualPet percentage={overallStats.percentage} />
                        </div>
                    </div>
                </div>

                {/* Subject bars */}
                <div className="glass-card p-6">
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
            <div className="glass-card p-6 bg-gradient-to-r from-gray-900/80 to-gray-900/40">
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
