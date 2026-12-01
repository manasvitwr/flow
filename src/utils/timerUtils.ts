// Use the local calendar day so the stored focus total rolls over at the same
// midnight the user sees in the timeline, not at UTC midnight.
export const getTodayKey = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
export const FOCUS_KEY = (date = new Date()) => `focusTime-${getTodayKey(date)}`;
export const TASKS_KEY = 'tasks';
export const BOOKMARKS_KEY = 'bookmarks';
export const DAY_START_KEY = 'dayStartHour';

// Accumulated focus persistence. `focusSeconds` is the committed total for the
// current period, `focusPeriodStart` marks the boundary it belongs to, and
// `focusSessionStart` records an in-progress (uncommitted) session so a refresh
// can recover elapsed time instead of losing it.
export const FOCUS_SECONDS_KEY = 'focusSeconds';
export const FOCUS_PERIOD_KEY = 'focusPeriodStart';
export const SESSION_START_KEY = 'focusSessionStart';
export const FOCUS_HISTORY_KEY = 'focusHistory';
export const FOCUS_INTERVAL_KEY = 'focusResetIntervalHours';
export const FOCUS_GOAL_KEY = 'focusGoalSeconds';

export const DEFAULT_DURATION = 45 * 60;
export const MAX_SECONDS = 59 * 60;
export const DEFAULT_DAY_START = 0;
export const DEFAULT_INTERVAL_HOURS = 24;
export const DEFAULT_GOAL_SECONDS = 4 * 3600;

export function formatFocusTime(totalSeconds: number): string {
    const s = Math.floor(totalSeconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m`;
    return `${sec}s`;
}

// A focus period starts at the configured local "start of day" hour and spans
// `intervalHours` (24 or 48). Boundaries are anchored to the calendar day so a
// 48-hour period covers two consecutive 24-hour cycles starting on an even day.
export function computePeriodStart(nowMs: number, dayStartHour: number, intervalHours: number): number {
    const dayStart = Math.max(0, Math.min(23, Math.floor(dayStartHour)));
    const interval = intervalHours === 48 ? 48 : 24;
    const now = new Date(nowMs);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), dayStart, 0, 0, 0).getTime();
    let start = nowMs < todayStart ? todayStart - 86400000 : todayStart;
    if (interval === 48) {
        const dayNum = Math.floor(Date.UTC(
            new Date(start).getFullYear(),
            new Date(start).getMonth(),
            new Date(start).getDate()
        ) / 86400000);
        if (dayNum % 2 !== 0) start -= 86400000;
    }
    return start;
}

// Validate a persisted reset interval; anything unexpected falls back to 24h.
export function parseResetInterval(raw: string | null | undefined): number {
    const n = Number(raw);
    return n === 48 ? 48 : 24;
}

// Validate a persisted daily goal (seconds). Non-positive/invalid -> default.
export function parseGoalSeconds(raw: string | null | undefined): number {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return DEFAULT_GOAL_SECONDS;
    return Math.min(Math.floor(n), 24 * 3600);
}

// Parse a "HH:MM" time string into a decimal hour (0–24, where 24 is only
// valid as 24:00). Returns null for invalid input so callers can safely ignore
// bad data; empty parts are rejected rather than coerced to zero.
export function timeStringToHour(timeStr: string): number | null {
    const parts = String(timeStr).split(':');
    if (parts.length !== 2) return null;
    const [hPart, mPart] = parts;
    if (hPart.trim() === '' || mPart.trim() === '') return null;
    const h = Number(hPart);
    const m = Number(mPart);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    if (h < 0 || h > 24 || m < 0 || m >= 60) return null;
    if (h === 24 && m !== 0) return null;
    return h + m / 60;
}

// Clamp and validate a persisted day-start hour (0–23). Falls back to midnight.
export function parseDayStart(raw: string | null | undefined): number {
    if (raw === null || raw === undefined) return DEFAULT_DAY_START;
    const n = Number(raw);
    if (!Number.isFinite(n)) return DEFAULT_DAY_START;
    return Math.max(0, Math.min(23, Math.floor(n)));
}

// Clamp a configured duration to the timer cap (59:00).
export function clampDuration(duration: number): number {
    return Math.min(duration, MAX_SECONDS);
}

// Advance remaining time by one minute, clamped to the timer cap.
export function clampAddMinute(remaining: number): number {
    return Math.min(remaining + 60, MAX_SECONDS);
}

// Reduce remaining time by one minute, flooring at zero.
export function clampSubtractMinute(remaining: number): number {
    return Math.max(remaining - 60, 0);
}

// Split an in-progress session at a period boundary. Elapsed time before the
// boundary belongs to the previous (archived) period; the session resumes from
// the boundary so the same seconds are never credited to two periods.
export function splitSessionAtBoundary(
    committed: number,
    sessionStart: number | null,
    boundary: number
): { archivedSeconds: number; newSessionStart: number | null } {
    if (sessionStart == null) {
        return { archivedSeconds: committed, newSessionStart: null };
    }
    const elapsedBefore = Math.max(0, Math.round((boundary - sessionStart) / 1000));
    return { archivedSeconds: committed + elapsedBefore, newSessionStart: boundary };
}

// Parse a task duration in minutes. Returns null for empty/non-numeric or
// non-positive input, and clamps valid values to the 59-minute timer cap.
export function parseTaskMinutes(raw: string | number): number | null {
    const mins = typeof raw === 'number' ? raw : parseInt(raw, 10);
    if (!Number.isFinite(mins) || mins <= 0) return null;
    return Math.min(Math.floor(mins), 59);
}

// Map an absolute hour (0–24) to its position within a day that begins at
// `dayStart`. Result is a decimal hour in [0, 24) relative to the day start.
export function offsetHour(hour: number, dayStart: number): number {
    return (((hour - dayStart) % 24) + 24) % 24;
}

// Render an absolute hour as a 12-hour clock label (e.g. 0 -> "12 AM").
export function formatHourLabel(hour: number): string {
    const h = ((Math.floor(hour) % 24) + 24) % 24;
    if (h === 0) return '12 AM';
    if (h < 12) return `${h} AM`;
    if (h === 12) return '12 PM';
    return `${h - 12} PM`;
}
