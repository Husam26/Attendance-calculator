import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
    eachDayOfInterval,
    startOfYear,
    startOfDay,
    format,
    parseISO,
    isValid,
    isAfter,
    getDay,
} from 'date-fns';
import { SUBJECTS, THRESHOLD } from '../data/subjects';
import {
    toDateKey,
    getSubjectsForDay,
    calcSubjectStats,
    calcOverallStats,
    calcClassesNeeded,
    buildWeeklyTrend,
} from '../utils/attendanceUtils';

const AttendanceContext = createContext(null);

const STORAGE_KEYS = {
    attendance: 'att_attendance',
    holidays: 'att_holidays',
};

function loadFromStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function saveToStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // ignore
    }
}

export function AttendanceProvider({ children }) {
    const today = useMemo(() => startOfDay(new Date()), []);

    // attendance: { [dateKey]: { [subjectId]: boolean } }
    const [attendance, setAttendance] = useState(() =>
        loadFromStorage(STORAGE_KEYS.attendance, {})
    );

    // holidays: array of YYYY-MM-DD strings
    const [holidays, setHolidays] = useState(() =>
        loadFromStorage(STORAGE_KEYS.holidays, [])
    );

    // Persist on change
    useEffect(() => {
        saveToStorage(STORAGE_KEYS.attendance, attendance);
    }, [attendance]);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.holidays, holidays);
    }, [holidays]);

    // All class days from Jan 1 to today
    const allDays = useMemo(() => {
        const yearStart = startOfYear(today);
        return eachDayOfInterval({ start: yearStart, end: today });
    }, [today]);

    const holidaySet = useMemo(() => new Set(holidays), [holidays]);

    // Mark all subjects attended / absent for a given day
    const markFullDay = useCallback((dateKey, attended) => {
        const date = parseISO(dateKey);
        if (!isValid(date)) return;
        const subjects = getSubjectsForDay(date);

        setAttendance((prev) => {
            const dayData = { ...(prev[dateKey] || {}) };
            subjects.forEach((subId) => {
                dayData[subId] = attended;
            });
            return { ...prev, [dateKey]: dayData };
        });
    }, []);

    // Mark a single subject on a day
    const markSubject = useCallback((dateKey, subjectId, attended) => {
        setAttendance((prev) => {
            const dayData = { ...(prev[dateKey] || {}) };
            dayData[subjectId] = attended;
            return { ...prev, [dateKey]: dayData };
        });
    }, []);

    // Toggle holiday
    const toggleHoliday = useCallback((dateKey) => {
        setHolidays((prev) => {
            if (prev.includes(dateKey)) {
                return prev.filter((d) => d !== dateKey);
            }
            // Clear attendance for that day when marking holiday
            setAttendance((att) => {
                const next = { ...att };
                delete next[dateKey];
                return next;
            });
            return [...prev, dateKey];
        });
    }, []);

    // Clear all attendance for a day
    const clearDay = useCallback((dateKey) => {
        setAttendance((prev) => {
            const next = { ...prev };
            delete next[dateKey];
            return next;
        });
    }, []);

    // Per-subject stats
    const subjectStats = useMemo(() => {
        return SUBJECTS.reduce((acc, sub) => {
            acc[sub.id] = calcSubjectStats(sub.id, allDays, attendance, holidaySet);
            return acc;
        }, {});
    }, [allDays, attendance, holidaySet]);

    // Overall stats
    const overallStats = useMemo(
        () => calcOverallStats(allDays, attendance, holidaySet),
        [allDays, attendance, holidaySet]
    );

    // Classes needed per subject
    const classesNeeded = useMemo(() => {
        return SUBJECTS.reduce((acc, sub) => {
            const { attended, total } = subjectStats[sub.id];
            acc[sub.id] = calcClassesNeeded(attended, total, THRESHOLD);
            return acc;
        }, {});
    }, [subjectStats]);

    // Weekly trend
    const weeklyTrend = useMemo(
        () => buildWeeklyTrend(allDays, attendance, holidaySet),
        [allDays, attendance, holidaySet]
    );

    // Subject breakdown for bar chart
    const subjectChartData = useMemo(() => {
        return SUBJECTS.map((sub) => ({
            name: sub.shortName,
            fullName: sub.name,
            pct: subjectStats[sub.id].percentage,
            fill: sub.color,
        }));
    }, [subjectStats]);

    const value = {
        today,
        allDays,
        attendance,
        holidays: holidaySet,
        holidayList: holidays,
        subjectStats,
        overallStats,
        classesNeeded,
        weeklyTrend,
        subjectChartData,
        markFullDay,
        markSubject,
        toggleHoliday,
        clearDay,
    };

    return (
        <AttendanceContext.Provider value={value}>
            {children}
        </AttendanceContext.Provider>
    );
}

export function useAttendance() {
    const ctx = useContext(AttendanceContext);
    if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
    return ctx;
}
