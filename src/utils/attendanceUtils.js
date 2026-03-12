import {
  startOfYear,
  eachDayOfInterval,
  format,
  isAfter,
  startOfDay,
  getDay,
  parseISO,
  differenceInDays,
  isValid,
} from 'date-fns';
import { SUBJECTS } from '../data/subjects';

/**
 * Get all days from Jan 1 of current year up to (and including) today.
 */
export function getDaysFromYearStart(referenceDate) {
  const today = startOfDay(referenceDate || new Date());
  const yearStart = startOfOfYear(today);
  return eachDayOfInterval({ start: yearStart, end: today });
}

function startOfOfYear(date) {
  return startOfYear(date);
}

/**
 * For a given day (JS Date), return which subjects have class.
 * Returns array of subject IDs.
 */
export function getSubjectsForDay(date) {
  const dayOfWeek = getDay(date); // 0=Sun, 1=Mon, ...6=Sat
  return SUBJECTS.filter((s) => s.days.includes(dayOfWeek)).map((s) => s.id);
}

/**
 * Returns true if a date string (YYYY-MM-DD) is today or in the past.
 */
export function isPastOrToday(dateStr, today) {
  const d = parseISO(dateStr);
  if (!isValid(d)) return false;
  return !isAfter(startOfDay(d), startOfDay(today));
}

/**
 * Format a Date to YYYY-MM-DD key string.
 */
export function toDateKey(date) {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Calculate stats for a subject: { total, attended, percentage }
 * Excludes holidays.
 */
export function calcSubjectStats(subjectId, allDays, attendance, holidays) {
  let total = 0;
  let attended = 0;

  allDays.forEach((day) => {
    const key = toDateKey(day);
    if (holidays.has(key)) return; // skip holidays
    const subjectsOnDay = getSubjectsForDay(day);
    if (!subjectsOnDay.includes(subjectId)) return; // no class this day

    total += 1;

    const dayAttendance = attendance[key];
    if (dayAttendance && dayAttendance[subjectId] === true) {
      attended += 1;
    }
  });

  const percentage = total === 0 ? 0 : Math.round((attended / total) * 100);
  return { total, attended, percentage };
}

/**
 * Calculate how many more consecutive classes are needed to reach threshold%.
 * Returns -1 if already at threshold.
 */
export function calcClassesNeeded(attended, total, threshold = 70) {
  const pct = total === 0 ? 0 : (attended / total) * 100;
  if (pct >= threshold) return -1; // already safe

  // Solve: (attended + x) / (total + x) >= threshold/100
  // attended + x >= threshold/100 * (total + x)
  // attended + x >= threshold*total/100 + threshold*x/100
  // x (1 - threshold/100) >= threshold*total/100 - attended
  // x >= (threshold*total/100 - attended) / (1 - threshold/100)
  const t = threshold / 100;
  const needed = Math.ceil((t * total - attended) / (1 - t));
  return Math.max(0, needed);
}

/**
 * Build weekly trend data: last 8 weeks, overall attendance % per week.
 */
export function buildWeeklyTrend(allDays, attendance, holidays) {
  const weeks = {};

  allDays.forEach((day) => {
    const key = toDateKey(day);
    if (holidays.has(key)) return;

    // Calculate week number from year start
    const yearStart = startOfYear(day);
    const weekNum = Math.ceil((differenceInDays(day, yearStart) + 1) / 7);
    const weekLabel = `W${weekNum}`;

    if (!weeks[weekNum]) {
      weeks[weekNum] = { label: weekLabel, total: 0, attended: 0 };
    }

    const subjectsOnDay = getSubjectsForDay(day);
    subjectsOnDay.forEach((subId) => {
      weeks[weekNum].total += 1;
      const dayAtt = attendance[key];
      if (dayAtt && dayAtt[subId] === true) {
        weeks[weekNum].attended += 1;
      }
    });
  });

  const sortedWeeks = Object.values(weeks)
    .sort((a, b) => {
      const aNum = parseInt(a.label.slice(1));
      const bNum = parseInt(b.label.slice(1));
      return aNum - bNum;
    })
    .slice(-10); // last 10 weeks

  return sortedWeeks.map((w) => ({
    week: w.label,
    pct: w.total === 0 ? 0 : Math.round((w.attended / w.total) * 100),
  }));
}

/**
 * Calculate overall attendance stats across all subjects.
 */
export function calcOverallStats(allDays, attendance, holidays) {
  let total = 0;
  let attended = 0;

  allDays.forEach((day) => {
    const key = toDateKey(day);
    if (holidays.has(key)) return;
    const subjectsOnDay = getSubjectsForDay(day);
    subjectsOnDay.forEach((subId) => {
      total += 1;
      const dayAtt = attendance[key];
      if (dayAtt && dayAtt[subId] === true) {
        attended += 1;
      }
    });
  });

  const percentage = total === 0 ? 0 : Math.round((attended / total) * 100);
  return { total, attended, percentage };
}
