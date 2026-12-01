import { useState, useEffect, useRef, useCallback } from 'react';
import { MAX_SECONDS } from '../utils/timerUtils';

export function useTimer(
    initialDuration: number,
    resetKey: number,       // changes only when we want a real reset (e.g. task switch)
    onEnd: () => void
) {
    const initialTime = Math.min(initialDuration, MAX_SECONDS);
    const [timeRemaining, setTimeRemaining] = useState(initialTime);
    const [isRunning, setIsRunning] = useState(false);
    const endTimeRef = useRef<number | null>(null);
    // Mirrors the latest remaining time so imperative controls can return the
    // exact new value even before React re-renders.
    const timeRef = useRef(initialTime);

    // Reset ONLY when resetKey changes, not when duration is synced back from App
    useEffect(() => {
        const next = Math.min(initialDuration, MAX_SECONDS);
        timeRef.current = next;
        setTimeRemaining(next);
        setIsRunning(false);
        endTimeRef.current = null;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetKey]);

    useEffect(() => {
        let intervalId: number | undefined;

        if (isRunning) {
            if (!endTimeRef.current) {
                endTimeRef.current = Date.now() + timeRemaining * 1000;
            }

            intervalId = setInterval(() => {
                const now = Date.now();
                const remaining = Math.round((endTimeRef.current! - now) / 1000);

                if (remaining <= 0) {
                    timeRef.current = 0;
                    setTimeRemaining(0);
                    setIsRunning(false);
                    endTimeRef.current = null;
                    onEnd();
                } else {
                    timeRef.current = remaining;
                    setTimeRemaining(remaining);
                }
            }, 100);
        } else {
            endTimeRef.current = null;
        }

        return () => clearInterval(intervalId);
    }, [isRunning, onEnd, timeRemaining]);

    const start = useCallback(() => setIsRunning(true), []);

    // Imperative controls return the new remaining value so callers can keep
    // derived state in sync without reading a stale render snapshot.
    const pause = useCallback(() => {
        setIsRunning(false);
        return timeRef.current;
    }, []);

    const addMinute = useCallback(() => {
        const newT = Math.min(timeRef.current + 60, MAX_SECONDS);
        timeRef.current = newT;
        setTimeRemaining(newT);
        if (isRunning && endTimeRef.current) {
            endTimeRef.current = Date.now() + newT * 1000;
        }
        return newT;
    }, [isRunning]);

    const subtractMinute = useCallback(() => {
        const newT = Math.max(timeRef.current - 60, 0);
        timeRef.current = newT;
        setTimeRemaining(newT);
        if (isRunning && endTimeRef.current) {
            endTimeRef.current = Date.now() + newT * 1000;
        }
        return newT;
    }, [isRunning]);

    const reset = useCallback((dur: number) => {
        const next = Math.min(dur, MAX_SECONDS);
        timeRef.current = next;
        setIsRunning(false);
        endTimeRef.current = null;
        setTimeRemaining(next);
        return next;
    }, []);

    return { timeRemaining, isRunning, start, pause, addMinute, subtractMinute, reset };
}
