import { useCallback, useEffect, useRef, useState } from 'react';
import {
    computePeriodStart,
    FOCUS_HISTORY_KEY,
    FOCUS_KEY,
    FOCUS_PERIOD_KEY,
    FOCUS_SECONDS_KEY,
    MAX_SECONDS,
    SESSION_START_KEY,
} from '../utils/timerUtils';

export interface FocusPeriod {
    periodStart: number;
    seconds: number;
}

function loadNumber(key: string): number {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) ? n : 0;
}

function loadHistory(): FocusPeriod[] {
    try {
        const parsed = JSON.parse(localStorage.getItem(FOCUS_HISTORY_KEY) || '[]');
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((p) => p && typeof p === 'object' && Number.isFinite(Number(p.periodStart)) && Number.isFinite(Number(p.seconds)))
            .map((p) => ({ periodStart: Number(p.periodStart), seconds: Math.max(0, Number(p.seconds)) }));
    } catch {
        return [];
    }
}

// Accumulated-focus model. `committed` is the persisted total for the current
// period; an in-progress session is tracked by `sessionStartRef` (a timestamp)
// and only committed on pause/complete, so pause/resume never double-counts.
// Elapsed time is derived from wall-clock timestamps rather than interval ticks.
export function useFocus(dayStart: number, intervalHours: number) {
    const [committed, setCommitted] = useState<number>(0);
    const [periodStart, setPeriodStart] = useState<number>(() =>
        computePeriodStart(Date.now(), dayStart, intervalHours)
    );
    const [history, setHistory] = useState<FocusPeriod[]>(() => loadHistory());
    const sessionStartRef = useRef<number | null>(null);
    // Mirror of `committed` read synchronously so roll-over can archive the
    // exact latest total without relying on a stale render closure.
    const committedRef = useRef<number>(0);

    // Track previous settings so a settings change re-anchors the period without
    // triggering a natural roll-over that would erase progress.
    const settingsRef = useRef({ dayStart, intervalHours });

    // Load persisted state once: migrate the legacy per-day key, recover an
    // interrupted session, and roll over a stale period if a new one has begun.
    useEffect(() => {
        const now = Date.now();
        let seconds = loadNumber(FOCUS_SECONDS_KEY);
        let storedPeriod = loadNumber(FOCUS_PERIOD_KEY);
        const currentPeriod = computePeriodStart(now, dayStart, intervalHours);

        if (!localStorage.getItem(FOCUS_SECONDS_KEY)) {
            const legacy = Number(localStorage.getItem(FOCUS_KEY()));
            if (Number.isFinite(legacy) && legacy > 0) {
                seconds = legacy;
                storedPeriod = currentPeriod;
            }
        }

        const sessionStart = loadNumber(SESSION_START_KEY);
        if (sessionStart > 0) {
            const elapsed = Math.max(0, Math.min(Math.round((now - sessionStart) / 1000), MAX_SECONDS));
            if (elapsed > 0) seconds += elapsed;
            localStorage.removeItem(SESSION_START_KEY);
        }

        if (storedPeriod && storedPeriod < currentPeriod) {
            setHistory((h) => {
                const next = seconds > 0 ? [...h, { periodStart: storedPeriod, seconds }] : h;
                return next.slice(-30);
            });
            seconds = 0;
            storedPeriod = currentPeriod;
        } else if (!storedPeriod) {
            storedPeriod = currentPeriod;
        }

        committedRef.current = seconds;
        setCommitted(seconds);
        setPeriodStart(storedPeriod);
        sessionStartRef.current = null;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        committedRef.current = committed;
    }, [committed]);

    useEffect(() => {
        localStorage.setItem(FOCUS_SECONDS_KEY, String(committed));
    }, [committed]);

    useEffect(() => {
        localStorage.setItem(FOCUS_PERIOD_KEY, String(periodStart));
    }, [periodStart]);

    useEffect(() => {
        localStorage.setItem(FOCUS_HISTORY_KEY, JSON.stringify(history));
    }, [history]);

    // Re-check the boundary each render (timer ticks drive this) so a period
    // crossing mid-session is detected without a dedicated interval.
    const currentPeriod = computePeriodStart(Date.now(), dayStart, intervalHours);

    useEffect(() => {
        const prevSettings = settingsRef.current;
        const settingsChanged =
            prevSettings.dayStart !== dayStart || prevSettings.intervalHours !== intervalHours;
        settingsRef.current = { dayStart, intervalHours };

        if (settingsChanged) {
            // Preserve accumulated progress; just re-anchor to the new boundary.
            setPeriodStart(computePeriodStart(Date.now(), dayStart, intervalHours));
            return;
        }

        // Natural period roll-over. Archive the previous period's total exactly
        // once (including any active-session elapsed up to the boundary), then
        // split a live session so pre-boundary time is never credited twice.
        if (periodStart < currentPeriod) {
            const elapsedBefore =
                sessionStartRef.current != null
                    ? Math.max(0, Math.round((currentPeriod - sessionStartRef.current) / 1000))
                    : 0;
            const oldTotal = committedRef.current + elapsedBefore;
            if (oldTotal > 0) {
                setHistory((h) => [...h, { periodStart, seconds: oldTotal }].slice(-30));
            }
            committedRef.current = 0;
            setCommitted(0);
            setPeriodStart(currentPeriod);
            if (sessionStartRef.current != null) {
                sessionStartRef.current = currentPeriod;
                localStorage.setItem(SESSION_START_KEY, String(currentPeriod));
            }
        }
    }, [currentPeriod, dayStart, intervalHours, periodStart]);

    const startSession = useCallback(() => {
        sessionStartRef.current = Date.now();
        localStorage.setItem(SESSION_START_KEY, String(sessionStartRef.current));
    }, []);

    const commitElapsed = useCallback(() => {
        const start = sessionStartRef.current;
        if (start == null) return;
        const elapsed = Math.max(0, Math.round((Date.now() - start) / 1000));
        sessionStartRef.current = null;
        localStorage.removeItem(SESSION_START_KEY);
        if (elapsed > 0) {
            committedRef.current += elapsed;
            setCommitted((s) => s + elapsed);
        }
    }, []);

    const discardElapsed = useCallback(() => {
        sessionStartRef.current = null;
        localStorage.removeItem(SESSION_START_KEY);
    }, []);

    const resetFocus = useCallback(() => {
        discardElapsed();
        committedRef.current = 0;
        setCommitted(0);
        setPeriodStart(computePeriodStart(Date.now(), dayStart, intervalHours));
    }, [dayStart, intervalHours, discardElapsed]);

    // Live total = committed + elapsed of the active session, recomputed every
    // render (the running timer re-renders ~10x/sec).
    const liveSeconds =
        committed +
        (sessionStartRef.current != null
            ? Math.max(0, (Date.now() - sessionStartRef.current) / 1000)
            : 0);

    return {
        liveSeconds,
        committed,
        history,
        startSession,
        commitElapsed,
        discardElapsed,
        resetFocus,
    };
}
