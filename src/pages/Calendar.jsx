import React, { useState, useMemo } from 'react';
import {
    format,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    getDay,
    isSameDay,
    parseISO,
    isAfter,
    startOfDay,
    isBefore,
    startOfYear,
    addMonths,
    subMonths,
    getDaysInMonth,
} from 'date-fns';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS } from '../data/subjects';
import { toDateKey, getSubjectsForDay } from '../utils/attendanceUtils';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDayStatus(dateKey, attendance, holidays, subjectsOnDay) {
    if (holidays.has(dateKey)) return 'holiday';
    const dayAtt = attendance[dateKey];
    if (!dayAtt || subjectsOnDay.length === 0) return 'none';
    const vals = subjectsOnDay.map((s) => dayAtt[s]);
    if (vals.every((v) => v === true)) return 'full';
    if (vals.some((v) => v === true)) return 'partial';
    if (vals.every((v) => v === false)) return 'absent';
    return 'none';
}

// Individual day cell
function DayCell({ date, today, attendance, holidays, onSelect, selectedDate }) {
    const dateKey = toDateKey(date);
    const isFuture = isAfter(startOfDay(date), startOfDay(today));
    const isToday = isSameDay(date, today);
    const isBeforeYear = isBefore(date, startOfYear(today));
    const subjectsOnDay = getSubjectsForDay(date);
    const hasClass = subjectsOnDay.length > 0;
    const status = getDayStatus(dateKey, attendance, holidays, subjectsOnDay);
    const isSelected = selectedDate === dateKey;

    let cellClass = 'calendar-day ';
    if (isFuture || isBeforeYear) cellClass += ' future';
    else if (status === 'holiday') cellClass += ' holiday';
    else if (status === 'full') cellClass += ' full-attended';
    else if (status === 'partial') cellClass += ' partial-attended';
    else if (status === 'absent') cellClass += ' absent';
    if (isToday) cellClass += ' today';
    if (!hasClass && !isFuture) cellClass += ' no-class';
    if (isSelected) cellClass += ' ring-2 ring-brand-400';

    const handleClick = () => {
        if (!isFuture && !isBeforeYear) onSelect(dateKey);
    };

    return (
        <div className={cellClass} onClick={handleClick} title={dateKey}>
            <span className={`text-xs font-medium ${isToday ? 'text-brand-400' : isFuture ? 'text-gray-600' : 'text-gray-300'}`}>
                {date.getDate()}
            </span>
            {!isFuture && !isBeforeYear && (
                <div className="flex gap-0.5 flex-wrap justify-center">
                    {subjectsOnDay.slice(0, 4).map((subId) => {
                        const sub = SUBJECTS.find((s) => s.id === subId);
                        if (!sub) return null;
                        const isHoliday = holidays.has(dateKey);
                        const dayAtt = attendance[dateKey];
                        const attended = dayAtt && dayAtt[subId] === true;
                        const marked = dayAtt && dayAtt[subId] !== undefined;
                        return (
                            <div
                                key={subId}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{
                                    backgroundColor: isHoliday
                                        ? '#a855f7'
                                        : attended
                                            ? sub.color
                                            : marked
                                                ? '#374151'
                                                : '#374151',
                                    opacity: isHoliday || attended ? 1 : marked ? 0.5 : 0.3,
                                }}
                                title={sub.name}
                            />
                        );
                    })}
                </div>
            )}
            {status === 'holiday' && <span className="text-purple-400 text-xs">🏖</span>}
        </div>
    );
}

// Detail panel for a selected day
function DayDetail({ dateKey, today }) {
    const { attendance, holidays, markFullDay, markSubject, toggleHoliday, clearDay } = useAttendance();
    const date = parseISO(dateKey);
    const isHoliday = holidays.has(dateKey);
    const subjectsOnDay = getSubjectsForDay(date);
    const dayAtt = attendance[dateKey] || {};
    const isFuture = isAfter(startOfDay(date), startOfDay(today));

    if (isFuture) {
        return (
            <div className="glass-card p-5 flex items-center justify-center h-40">
                <p className="text-gray-500 text-sm">Future date — attendance cannot be marked</p>
            </div>
        );
    }

    if (subjectsOnDay.length === 0) {
        return (
            <div className="glass-card p-5">
                <p className="font-semibold text-white mb-1">{format(date, 'EEEE, MMM d, yyyy')}</p>
                <p className="text-gray-500 text-sm">No classes scheduled on {format(date, 'EEEE')}s.</p>
                <button
                    id={`holiday-btn-${dateKey}`}
                    onClick={() => toggleHoliday(dateKey)}
                    className={`mt-3 text-xs px-3 py-1.5 rounded-lg border transition-all ${isHoliday
                        ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                        : 'border-gray-700 text-gray-400 hover:border-purple-500/40 hover:text-purple-300'
                        }`}
                >
                    {isHoliday ? '🏖 Unmark Holiday' : '🏖 Mark as Holiday'}
                </button>
            </div>
        );
    }

    const allAttended = subjectsOnDay.every((s) => dayAtt[s] === true);
    const hasAnyRecord = attendance[dateKey] !== undefined;

    return (
        <div className="glass-card p-5 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <p className="font-semibold text-white">{format(date, 'EEEE, MMM d, yyyy')}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{subjectsOnDay.length} class{subjectsOnDay.length > 1 ? 'es' : ''} scheduled</p>
                </div>
                <button
                    id={`holiday-btn-${dateKey}`}
                    onClick={() => toggleHoliday(dateKey)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${isHoliday
                        ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                        : 'border-gray-700 text-gray-400 hover:border-purple-500/40 hover:text-purple-300'
                        }`}
                >
                    {isHoliday ? '🏖 Unmark Holiday' : '🏖 Mark Holiday'}
                </button>
            </div>

            {isHoliday ? (
                <div className="flex items-center gap-2 py-4 text-purple-400">
                    <span className="text-2xl">🏖</span>
                    <span className="font-medium">Holiday — attendance not counted</span>
                </div>
            ) : (
                <>
                    {/* Quick buttons */}
                    <div className="flex gap-2 mb-4">
                        <button
                            id={`full-day-attended-${dateKey}`}
                            onClick={() => markFullDay(dateKey, true)}
                            className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-all ${allAttended
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'border-gray-700 text-gray-400 hover:border-emerald-500/40 hover:text-emerald-300'
                                }`}
                        >
                            ✔ All Attended
                        </button>
                        <button
                            id={`full-day-absent-${dateKey}`}
                            onClick={() => markFullDay(dateKey, false)}
                            className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-all ${!allAttended && subjectsOnDay.every((s) => dayAtt[s] === false)
                                ? 'bg-red-500/20 border-red-500/40 text-red-300'
                                : 'border-gray-700 text-gray-400 hover:border-red-500/40 hover:text-red-300'
                                }`}
                        >
                            ✘ All Absent
                        </button>
                    </div>
                    {/* Clear day */}
                    {hasAnyRecord && (
                        <button
                            id={`clear-day-${dateKey}`}
                            onClick={() => clearDay(dateKey)}
                            className="w-full py-2 mb-4 text-xs font-medium rounded-lg border border-dashed border-gray-700 text-gray-500 hover:border-red-500/40 hover:text-red-400 transition-all"
                        >
                            ↺ Clear Day — Reset all attendance
                        </button>
                    )}

                    {/* Per-subject toggles */}
                    <div className="space-y-2">
                        {subjectsOnDay.map((subId) => {
                            const sub = SUBJECTS.find((s) => s.id === subId);
                            const attended = dayAtt[subId] === true;
                            const absent = dayAtt[subId] === false;
                            return (
                                <div
                                    key={subId}
                                    className="flex items-center justify-between rounded-lg p-3 border transition-all"
                                    style={{
                                        backgroundColor: attended
                                            ? sub.color + '18'
                                            : absent
                                                ? '#ef444418'
                                                : '#1f2937',
                                        borderColor: attended ? sub.color + '40' : absent ? '#ef444440' : '#374151',
                                    }}
                                >
                                    <div className="flex items-center gap-2">
                                        <span>{sub.icon}</span>
                                        <span className="text-sm font-medium text-gray-200">{sub.name}</span>
                                    </div>
                                    <div className="flex gap-1.5">
                                        <button
                                            id={`mark-attended-${dateKey}-${subId}`}
                                            onClick={() => markSubject(dateKey, subId, true)}
                                            className={`px-3 py-1 text-xs rounded-lg transition-all ${attended
                                                ? 'text-white font-semibold'
                                                : 'text-gray-500 hover:text-emerald-400'
                                                }`}
                                            style={{ backgroundColor: attended ? sub.color : 'transparent' }}
                                        >
                                            ✔
                                        </button>
                                        <button
                                            id={`mark-absent-${dateKey}-${subId}`}
                                            onClick={() => markSubject(dateKey, subId, false)}
                                            className={`px-3 py-1 text-xs rounded-lg transition-all ${absent
                                                ? 'bg-red-500 text-white font-semibold'
                                                : 'text-gray-500 hover:text-red-400'
                                                }`}
                                        >
                                            ✘
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}

export default function Calendar() {
    const { today, attendance, holidays } = useAttendance();
    const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedDate, setSelectedDate] = useState(toDateKey(today));

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Pad to start on Sunday
    const startPad = getDay(monthStart);
    const prefixDays = Array.from({ length: startPad }, (_, i) => null);

    const canGoBack = currentMonth > startOfYear(today);
    const canGoForward = format(currentMonth, 'yyyy-MM') < format(today, 'yyyy-MM');

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-white">Attendance Calendar</h1>
                <p className="text-gray-400 text-sm mt-1">Click a day to mark attendance or holidays</p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
                {/* Calendar grid */}
                <div className="xl:col-span-2 glass-card p-4 sm:p-6">
                    {/* Month nav */}
                    <div className="flex items-center justify-between mb-4">
                        <button
                            id="prev-month-btn"
                            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                            disabled={!canGoBack}
                            className="p-2 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            ‹
                        </button>
                        <h2 className="text-base font-semibold text-white">
                            {format(currentMonth, 'MMMM yyyy')}
                        </h2>
                        <button
                            id="next-month-btn"
                            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                            disabled={!canGoForward}
                            className="p-2 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            ›
                        </button>
                    </div>

                    {/* Day headers */}
                    <div className="grid grid-cols-7 mb-2">
                        {DAY_LABELS.map((d) => (
                            <div key={d} className="text-center text-xs font-medium text-gray-500 py-1">{d}</div>
                        ))}
                    </div>

                    {/* Days grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {prefixDays.map((_, i) => <div key={`pad-${i}`} />)}
                        {daysInMonth.map((date) => (
                            <DayCell
                                key={toDateKey(date)}
                                date={date}
                                today={today}
                                attendance={attendance}
                                holidays={holidays}
                                onSelect={setSelectedDate}
                                selectedDate={selectedDate}
                            />
                        ))}
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-800">
                        {[
                            { color: '#10b981', label: 'All Classes', bg: 'rgba(16,185,129,0.15)' },
                            { color: '#f59e0b', label: 'Partial', bg: 'rgba(245,158,11,0.15)' },
                            { color: '#ef4444', label: 'Absent', bg: 'rgba(239,68,68,0.1)' },
                            { color: '#a855f7', label: 'Holiday', bg: 'rgba(168,85,247,0.12)' },
                            { color: '#0ea5e9', label: 'Today', bg: 'transparent', ring: true },
                        ].map((item) => (
                            <div key={item.label} className="flex items-center gap-1.5">
                                <div
                                    className="w-4 h-4 rounded text-xs flex items-center justify-center"
                                    style={{
                                        backgroundColor: item.bg,
                                        border: item.ring ? '2px solid #0ea5e9' : `1px solid ${item.color}40`,
                                    }}
                                />
                                <span className="text-xs text-gray-500">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Day detail panel */}
                <div className="space-y-3 sm:space-y-4">
                    <DayDetail dateKey={selectedDate} today={today} />

                    {/* Subject legend */}
                    <div className="glass-card p-4">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Dot Colors</h3>
                        <div className="space-y-2">
                            {SUBJECTS.map((sub) => (
                                <div key={sub.id} className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                                    <span className="text-xs text-gray-400">{sub.icon} {sub.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
