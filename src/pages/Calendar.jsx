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
import { motion, AnimatePresence } from 'framer-motion';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS } from '../data/subjects';
import { toDateKey, getSubjectsForDay } from '../utils/attendanceUtils';
import { 
    playSelectDay, 
    playMonthSwipe, 
    playSwipeRight, 
    playSwipeLeft, 
    playClick,
    playSuccess
} from '../utils/audioSynth';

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

    // Custom dynamic colors and glowing border shadows
    let activeBorderGlow = {};
    if (isSelected) {
        let glowColor = 'rgba(14, 165, 233, 0.4)'; // brand color
        if (status === 'full') glowColor = 'rgba(16, 185, 129, 0.5)';
        else if (status === 'partial') glowColor = 'rgba(245, 158, 11, 0.5)';
        else if (status === 'absent') glowColor = 'rgba(239, 68, 68, 0.5)';
        else if (status === 'holiday') glowColor = 'rgba(168, 85, 247, 0.5)';
        
        activeBorderGlow = {
            boxShadow: `0 0 15px ${glowColor}, inset 0 0 5px ${glowColor}`,
            borderColor: status === 'full' ? '#10b981' : status === 'partial' ? '#f59e0b' : status === 'absent' ? '#ef4444' : status === 'holiday' ? '#a855f7' : '#0ea5e9'
        };
    }

    const handleClick = () => {
        if (!isFuture && !isBeforeYear) {
            onSelect(dateKey);
            playSelectDay();
        }
    };

    return (
        <motion.div 
            className={cellClass} 
            onClick={handleClick} 
            title={dateKey}
            style={activeBorderGlow}
            whileHover={!isFuture && !isBeforeYear ? { scale: 1.08, zIndex: 10 } : {}}
            whileTap={!isFuture && !isBeforeYear ? { scale: 0.95 } : {}}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
            <span className={`text-xs font-semibold ${isToday ? 'text-brand-400' : isFuture ? 'text-gray-600' : 'text-gray-300'}`}>
                {date.getDate()}
            </span>
            {!isFuture && !isBeforeYear && (
                <div className="flex gap-1 flex-wrap justify-center mt-1">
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
                                className="w-1.5 h-1.5 rounded-full transition-all duration-300"
                                style={{
                                    backgroundColor: isHoliday
                                        ? '#a855f7'
                                        : attended
                                            ? sub.color
                                            : marked
                                                ? '#475569'
                                                : '#334155',
                                    boxShadow: (attended && !isHoliday) ? `0 0 6px ${sub.color}` : 'none',
                                    opacity: isHoliday || attended ? 1 : marked ? 0.6 : 0.25,
                                }}
                                title={sub.name}
                            />
                        );
                    })}
                </div>
            )}
            {status === 'holiday' && <span className="text-purple-400 text-[10px] absolute bottom-0.5 right-1">🏖</span>}
        </motion.div>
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
            <div className="glass-card p-5 flex flex-col items-center justify-center h-48 border-slate-800/40">
                <span className="text-3xl mb-2">⏳</span>
                <p className="text-slate-500 text-sm font-medium">Future Date</p>
                <p className="text-slate-600 text-xs mt-1">Attendance cannot be logged yet</p>
            </div>
        );
    }

    if (subjectsOnDay.length === 0) {
        return (
            <div className="glass-card p-5 border-slate-800/40">
                <p className="font-bold text-white text-base">{format(date, 'EEEE, MMM d, yyyy')}</p>
                <div className="my-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-3">
                    <span className="text-xl">☕</span>
                    <div>
                        <p className="text-slate-300 text-xs font-semibold">No Classes Scheduled</p>
                        <p className="text-slate-500 text-[10px] mt-0.5">Enjoy your free time!</p>
                    </div>
                </div>
                <button
                    id={`holiday-btn-${dateKey}`}
                    onClick={() => {
                        toggleHoliday(dateKey);
                        playClick();
                    }}
                    className={`w-full py-2.5 rounded-xl border font-semibold text-xs transition-all active:scale-[0.98] ${isHoliday
                        ? 'bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20'
                        : 'bg-slate-950 border-slate-850 text-slate-400 hover:border-purple-500/30 hover:text-purple-400'
                        }`}
                >
                    {isHoliday ? '🏖 Dismiss Holiday' : '🏖 Log as Holiday'}
                </button>
            </div>
        );
    }

    const allAttended = subjectsOnDay.every((s) => dayAtt[s] === true);
    const hasAnyRecord = attendance[dateKey] !== undefined;

    return (
        <div className="glass-card p-5 animate-scale-in border-slate-800/40">
            <div className="flex items-start justify-between mb-5">
                <div>
                    <p className="font-bold text-white text-base leading-snug">{format(date, 'EEEE, MMM d')}</p>
                    <p className="text-[10px] font-bold text-brand-400 uppercase tracking-widest mt-0.5">
                        {subjectsOnDay.length} Class{subjectsOnDay.length > 1 ? 'es' : ''} on timetable
                    </p>
                </div>
                <button
                    id={`holiday-btn-${dateKey}`}
                    onClick={() => {
                        toggleHoliday(dateKey);
                        playClick();
                    }}
                    className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border transition-all active:scale-95 ${isHoliday
                        ? 'bg-purple-500/10 border-purple-500/30 text-purple-400'
                        : 'border-slate-800 text-slate-400 hover:border-purple-500/30 hover:text-purple-400'
                        }`}
                >
                    {isHoliday ? '🏖 Dismiss Holiday' : '🏖 Mark Holiday'}
                </button>
            </div>

            {isHoliday ? (
                <div className="flex flex-col items-center justify-center py-6 rounded-xl bg-purple-500/5 border border-purple-500/10 text-purple-400">
                    <span className="text-3xl mb-1">🏖</span>
                    <span className="font-bold text-xs uppercase tracking-wider">Holiday Marked</span>
                    <span className="text-slate-500 text-[10px] mt-0.5">Not calculated in attendance stats</span>
                </div>
            ) : (
                <>
                    {/* Quick buttons */}
                    <div className="flex gap-2 mb-4">
                        <button
                            id={`full-day-attended-${dateKey}`}
                            onClick={() => {
                                markFullDay(dateKey, true);
                                playSuccess();
                            }}
                            className={`flex-1 py-2.5 text-xs font-semibold rounded-xl border transition-all active:scale-[0.97] ${allAttended
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.08)]'
                                : 'border-slate-800 text-slate-400 hover:border-emerald-500/30 hover:text-emerald-400 hover:bg-emerald-500/5'
                                }`}
                        >
                            ✔ All Attended
                        </button>
                        <button
                            id={`full-day-absent-${dateKey}`}
                            onClick={() => {
                                markFullDay(dateKey, false);
                                playSwipeLeft();
                            }}
                            className={`flex-1 py-2.5 text-xs font-semibold rounded-xl border transition-all active:scale-[0.97] ${!allAttended && subjectsOnDay.every((s) => dayAtt[s] === false)
                                ? 'bg-red-500/15 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.08)]'
                                : 'border-slate-800 text-slate-400 hover:border-red-500/30 hover:text-red-400 hover:bg-red-500/5'
                                }`}
                        >
                            ✘ All Absent
                        </button>
                    </div>
                    
                    {/* Clear day */}
                    {hasAnyRecord && (
                        <button
                            id={`clear-day-${dateKey}`}
                            onClick={() => {
                                clearDay(dateKey);
                                playClick();
                            }}
                            className="w-full py-2 mb-4 text-xs font-semibold rounded-xl border border-dashed border-slate-800 text-slate-500 hover:border-red-500/30 hover:text-red-400 hover:bg-red-500/5 transition-all active:scale-[0.98]"
                        >
                            ↺ Reset All Classes
                        </button>
                    )}

                    {/* Per-subject toggles */}
                    <div className="space-y-2 mt-4">
                        {subjectsOnDay.map((subId) => {
                            const sub = SUBJECTS.find((s) => s.id === subId);
                            const attended = dayAtt[subId] === true;
                            const absent = dayAtt[subId] === false;
                            return (
                                <motion.div
                                    key={subId}
                                    className="flex items-center justify-between rounded-xl p-3 border transition-all"
                                    style={{
                                        backgroundColor: attended
                                            ? sub.bgColor
                                            : absent
                                                ? 'rgba(239, 68, 68, 0.05)'
                                                : 'rgba(15, 23, 42, 0.6)',
                                        borderColor: attended ? sub.color + '40' : absent ? 'rgba(239, 68, 68, 0.3)' : 'rgba(51, 65, 85, 0.3)',
                                    }}
                                    whileHover={{ scale: 1.01 }}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-lg">{sub.icon}</span>
                                        <span className="text-xs font-bold text-slate-200">{sub.name}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            id={`mark-attended-${dateKey}-${subId}`}
                                            onClick={() => {
                                                markSubject(dateKey, subId, true);
                                                playSwipeRight();
                                            }}
                                            className={`w-7 h-7 flex items-center justify-center text-xs rounded-lg transition-all active:scale-90 ${attended
                                                ? 'text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                                                : 'text-slate-500 bg-slate-900 border border-slate-800 hover:text-emerald-400 hover:border-emerald-500/30'
                                                }`}
                                            style={{ backgroundColor: attended ? sub.color : '' }}
                                        >
                                            ✔
                                        </button>
                                        <button
                                            id={`mark-absent-${dateKey}-${subId}`}
                                            onClick={() => {
                                                markSubject(dateKey, subId, false);
                                                playSwipeLeft();
                                            }}
                                            className={`w-7 h-7 flex items-center justify-center text-xs rounded-lg transition-all active:scale-90 ${absent
                                                ? 'bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                                                : 'text-slate-500 bg-slate-900 border border-slate-800 hover:text-red-400 hover:border-red-500/30'
                                                }`}
                                        >
                                            ✘
                                        </button>
                                    </div>
                                </motion.div>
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
    const [slideDirection, setSlideDirection] = useState(1); // 1 = right, -1 = left

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Pad to start on Sunday
    const startPad = getDay(monthStart);
    const prefixDays = Array.from({ length: startPad }, (_, i) => null);

    const canGoBack = currentMonth > startOfYear(today);
    const canGoForward = format(currentMonth, 'yyyy-MM') < format(today, 'yyyy-MM');

    const handleMonthChange = (delta) => {
        playMonthSwipe();
        setSlideDirection(delta);
        setCurrentMonth((m) => addMonths(m, delta));
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-white">Attendance Calendar</h1>
                <p className="text-gray-400 text-sm mt-1">Manage attendance or mark calendar days as holidays</p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
                {/* Calendar grid */}
                <div className="xl:col-span-2 glass-card p-4 sm:p-6 overflow-hidden">
                    {/* Month nav */}
                    <div className="flex items-center justify-between mb-6">
                        <button
                            id="prev-month-btn"
                            onClick={() => handleMonthChange(-1)}
                            disabled={!canGoBack}
                            className="p-2 rounded-xl border border-slate-800 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-90"
                        >
                            ◀
                        </button>
                        <h2 className="text-base font-extrabold text-white tracking-wide">
                            {format(currentMonth, 'MMMM yyyy')}
                        </h2>
                        <button
                            id="next-month-btn"
                            onClick={() => handleMonthChange(1)}
                            disabled={!canGoForward}
                            className="p-2 rounded-xl border border-slate-800 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-90"
                        >
                            ▶
                        </button>
                    </div>

                    {/* Day headers */}
                    <div className="grid grid-cols-7 mb-3">
                        {DAY_LABELS.map((d) => (
                            <div key={d} className="text-center text-[10px] font-black uppercase tracking-wider text-slate-500 py-1">{d}</div>
                        ))}
                    </div>

                    {/* Days grid container with slide/fade animation */}
                    <div className="relative min-h-[300px]">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentMonth.getTime()}
                                initial={{ opacity: 0, x: slideDirection * 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -slideDirection * 20 }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                className="grid grid-cols-7 gap-1.5"
                            >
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
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-4 mt-6 pt-5 border-t border-slate-800/80">
                        {[
                            { color: '#10b981', label: 'All Classes', bg: 'rgba(16,185,129,0.08)' },
                            { color: '#f59e0b', label: 'Partial', bg: 'rgba(245,158,11,0.08)' },
                            { color: '#ef4444', label: 'Absent', bg: 'rgba(239,68,68,0.05)' },
                            { color: '#a855f7', label: 'Holiday', bg: 'rgba(168,85,247,0.08)' },
                            { color: '#0ea5e9', label: 'Today', bg: 'transparent', ring: true },
                        ].map((item) => (
                            <div key={item.label} className="flex items-center gap-1.5">
                                <div
                                    className="w-4 h-4 rounded text-xs flex items-center justify-center transition-all duration-300"
                                    style={{
                                        backgroundColor: item.bg,
                                        border: item.ring ? '2px solid #0ea5e9' : `1px solid ${item.color}30`,
                                        boxShadow: !item.ring ? `inset 0 0 6px ${item.color}15` : 'none',
                                    }}
                                />
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Day detail panel */}
                <div className="space-y-4">
                    <DayDetail dateKey={selectedDate} today={today} />

                    {/* Subject legend */}
                    <div className="glass-card p-4 border-slate-800/40">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Timetable Indicators</h3>
                        <div className="space-y-2.5">
                            {SUBJECTS.map((sub) => (
                                <div key={sub.id} className="flex items-center gap-2.5">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color, boxShadow: `0 0 8px ${sub.color}` }} />
                                    <span className="text-xs font-semibold text-slate-400">{sub.icon} {sub.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
