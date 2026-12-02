import React, { useState, useEffect, useRef, useCallback } from "react";
import Timer from "./components/Timer";
import TaskManager from "./components/TaskManager";
import Timeline from "./components/Timeline";
import BookmarkOptions from "./components/BookmarkOptions";
import Settings from "./components/Settings";
import ConfirmDialog from "./components/ConfirmDialog";
import "./App.css";
import "./styles/global.css";
import Footer from './components/Footer';

import {
  TASKS_KEY, BOOKMARKS_KEY, DAY_START_KEY, FOCUS_INTERVAL_KEY, FOCUS_GOAL_KEY,
  formatFocusTime, timeStringToHour, parseDayStart, DEFAULT_DURATION,
  parseResetInterval, parseGoalSeconds,
} from './utils/timerUtils';
import { useTimer } from './hooks/useTimer';
import { useFocus } from './hooks/useFocus';
import { parseTasks, parseBookmarks } from './utils/storage';
import { BOOKMARK_OPTIONS_KEY, DEFAULT_BOOKMARK_OPTIONS, parseBookmarkOptions, generateBookmarkId } from './utils/bookmarks';
import type { Task, Bookmark, BookmarkOption } from './types';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => parseTasks(localStorage.getItem(TASKS_KEY)));
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [showTaskManager, setShowTaskManager] = useState(false);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => parseBookmarks(localStorage.getItem(BOOKMARKS_KEY)));
  const [bookmarkOptions, setBookmarkOptions] = useState<BookmarkOption[]>(() =>
    parseBookmarkOptions(localStorage.getItem(BOOKMARK_OPTIONS_KEY))
  );

  const [dayStart, setDayStart] = useState<number>(() => parseDayStart(localStorage.getItem(DAY_START_KEY)));
  const [intervalHours, setIntervalHours] = useState<number>(() => parseResetInterval(localStorage.getItem(FOCUS_INTERVAL_KEY)));
  const [goalSeconds, setGoalSeconds] = useState<number>(() => parseGoalSeconds(localStorage.getItem(FOCUS_GOAL_KEY)));

  // Accumulated focus lives here: `liveSeconds` includes the in-progress
  // session's elapsed time, committed separately on pause/complete.
  const {
    liveSeconds,
    history,
    startSession,
    commitElapsed,
    discardElapsed,
    resetFocus,
  } = useFocus(dayStart, intervalHours);

  const [showResetFocusDialog, setShowResetFocusDialog] = useState(false);
  const [showResetTimerDialog, setShowResetTimerDialog] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  // Play a short beep via the Web Audio API (the previous base64 WAV blob was
  // truncated/invalid and never decoded, so no sound was produced at all).
  const playBeep = useCallback(() => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Audio unavailable (e.g. no AudioContext support); skip silently.
    }
  }, []);

  // Persistence
  useEffect(() => {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem(BOOKMARK_OPTIONS_KEY, JSON.stringify(bookmarkOptions));
  }, [bookmarkOptions]);

  useEffect(() => {
    localStorage.setItem(DAY_START_KEY, String(dayStart));
  }, [dayStart]);

  useEffect(() => {
    localStorage.setItem(FOCUS_INTERVAL_KEY, String(intervalHours));
  }, [intervalHours]);

  useEffect(() => {
    localStorage.setItem(FOCUS_GOAL_KEY, String(goalSeconds));
  }, [goalSeconds]);

  const handleTaskEnd = useCallback(() => {
    // A completed session is committed once here (elapsed wall-clock time), so
    // it is never added twice and never depends on the configured duration.
    commitElapsed();
    playBeep();
    const idx = currentTaskIndex;
    setTasks((prev) => {
      const updated = [...prev];
      if (updated[idx]) updated[idx] = { ...updated[idx], completed: true };
      return updated;
    });

    if (currentTaskIndex < tasks.length - 1) {
      setCurrentTaskIndex((i: number) => i + 1);
    } else {
      setShowTaskManager(true);
    }
  }, [commitElapsed, playBeep, currentTaskIndex, tasks.length]);

  // Robust delta-time timer — resetKey=currentTaskIndex so only task switches reset the timer
  const {
    timeRemaining,
    isRunning,
    start: _start,
    pause: _pause,
    addMinute: _addMinute,
    subtractMinute: _subtractMinute,
    reset: _reset
  } = useTimer(tasks[currentTaskIndex]?.duration || DEFAULT_DURATION, currentTaskIndex, handleTaskEnd);

  // The task holds the *configured* duration while the timer owns remaining
  // time. Pause / + / - only affect the timer and never shrink the stored
  // task duration, so Reset and task edits always use the true configured value.
  const handleStart = () => {
    startSession();
    _start();
  };
  const handlePause = () => {
    commitElapsed();
    _pause();
  };
  const handleAddMinute = () => { _addMinute(); };
  const handleSubtractMinute = () => { _subtractMinute(); };

  // Reset the current timer back to its configured duration. Accumulated focus
  // is preserved; only the in-progress (uncommitted) session elapsed is dropped,
  // with a confirmation if the timer is currently running.
  const doResetTimer = () => {
    discardElapsed();
    _reset(tasks[currentTaskIndex]?.duration || DEFAULT_DURATION);
    setShowResetTimerDialog(false);
  };
  const requestResetTimer = () => {
    if (isRunning) setShowResetTimerDialog(true);
    else doResetTimer();
  };

  const handlePrevTask = () => {
    if (currentTaskIndex > 0) setCurrentTaskIndex((i) => i - 1);
  };
  const handleNextTask = () => {
    if (currentTaskIndex < tasks.length - 1) setCurrentTaskIndex((i) => i + 1);
    else setShowTaskManager(true);
  };
  const handleManageTasks = () => setShowTaskManager(true);

  const handleAddBookmark = (optionId: string, timeStr: string) => {
    const hour = timeStringToHour(timeStr);
    if (hour === null) return;
    const option = bookmarkOptions.find((o) => o.id === optionId);
    if (!option) return;
    setBookmarks((prev) => [...prev, {
      id: generateBookmarkId(),
      optionId,
      type: option.icon,
      hour,
      label: option.label,
    }]);
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleAddBookmarkOption = (label: string, icon: string) => {
    setBookmarkOptions((prev) => [...prev, {
      id: generateBookmarkId(),
      label: label.trim(),
      icon,
      isDefault: false,
      active: true,
    }]);
  };

  const handleEditBookmarkOption = (id: string, updates: { label?: string; icon?: string }) => {
    const old = bookmarkOptions.find((o) => o.id === id);
    setBookmarkOptions((prev) => prev.map((o) => (o.id === id ? { ...o, ...updates } : o)));
    // Keep timeline markers referencing this option in sync with its new name
    // and icon, matching by stable id first and legacy `type` as a fallback.
    if (old) {
      setBookmarks((markers) => markers.map((m) => {
        const matches = m.optionId === id || (!m.optionId && m.type === old.icon);
        if (!matches) return m;
        return {
          ...m,
          optionId: m.optionId ?? id,
          type: updates.icon ?? m.type,
          label: updates.label ?? m.label,
        };
      }));
    }
  };

  const handleDeleteBookmarkOption = (id: string) => {
    setBookmarkOptions((prev) => {
      const target = prev.find((o) => o.id === id);
      if (!target || target.isDefault) return prev;
      if (target.active && prev.filter((o) => o.active).length <= 1) return prev;
      return prev.filter((o) => o.id !== id);
    });
  };

  const handleToggleBookmarkOption = (id: string) => {
    setBookmarkOptions((prev) => {
      const target = prev.find((o) => o.id === id);
      if (!target) return prev;
      if (target.active && prev.filter((o) => o.active).length <= 1) return prev;
      return prev.map((o) => (o.id === id ? { ...o, active: !o.active } : o));
    });
  };

  const handleRestoreDefaultBookmarks = () => {
    setBookmarkOptions((prev) => {
      const defaultsById = new Map(DEFAULT_BOOKMARK_OPTIONS.map((d) => [d.id, d]));
      return prev.map((o) => {
        const d = defaultsById.get(o.id);
        return d ? { ...o, label: d.label, icon: d.icon, active: true } : o;
      });
    });
  };

  const handleAddTask = (task: Pick<Task, 'label' | 'duration'>) => {
    setTasks((prev) => [...prev, { label: task.label, duration: task.duration, startTimestamp: Date.now() }]);
    setShowTaskManager(false);
  };

  const handleDeleteTask = (index: number) => {
    setTasks((prev) => prev.filter((_, i) => i !== index));
    const newLength = tasks.length - 1;
    if (index === currentTaskIndex) {
      if (newLength > 0) {
        const nextIndex = Math.min(index, newLength - 1);
        setCurrentTaskIndex(nextIndex);
      } else {
        setCurrentTaskIndex(0);
        setShowTaskManager(true);
      }
    } else if (index < currentTaskIndex) {
      setCurrentTaskIndex(currentTaskIndex - 1);
    }
  };

  const handleReorderTasks = (fromIndex: number, toIndex: number) => {
    setTasks((prev) => {
      const next = [...prev];
      const [movedTask] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, movedTask);
      return next;
    });
    if (currentTaskIndex === fromIndex) setCurrentTaskIndex(toIndex);
    setShowTaskManager(false);
  };

  const handleEditTaskLabel = (newLabel: string) => {
    setTasks((tasks) => {
      const updated = [...tasks];
      if (updated[currentTaskIndex]) {
        updated[currentTaskIndex] = { ...updated[currentTaskIndex], label: newLabel };
      }
      return updated;
    });
  };

  const handleEditTask = (index: number, updates: Partial<Task>) => {
    setTasks((prev) => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], ...updates };
      }
      return updated;
    });
    // Editing the current task's duration reconfigures the timer from the new
    // configured value (committing any elapsed session first so focus is kept).
    if (index === currentTaskIndex && updates.duration != null) {
      commitElapsed();
      _reset(updates.duration);
    }
  };

  const minutes = String(Math.floor(timeRemaining / 60)).padStart(2, "0");
  const seconds = String(timeRemaining % 60).padStart(2, "0");
  const canScrollPrev = currentTaskIndex > 0;
  const canScrollNext = currentTaskIndex < tasks.length - 1;
  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;

  const tasksDone = tasks.filter((t) => t.completed).length;
  const periodsCompleted = history.length;

  return (
    <div className="app-root-layout">
      <div className="navbar">
        <span className="logo">
          <svg xmlns="http://www.w3.org/2000/svg" id="Capa_1" height="512" viewBox="0 0 592.495 592.495" width="75">
              <defs>
                <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="2" dy="4" stdDeviation="8" flood-color="rgba(18, 18, 18, 0.88)" />
                </filter>
              </defs>
              <g filter="url(#shadow)"><path d="m164.684 288.504c-5.469-.005-9.964-4.318-10.196-9.782-.95-23.91 7.148-47.299 22.678-65.502 4.87-6.08 10.312-11.679 16.251-16.72 4.237-3.725 10.692-3.31 14.417.927s3.31 10.692-.927 14.417c-.092.081-.186.161-.282.239-4.935 4.193-9.458 8.848-13.508 13.901-12.373 14.388-18.876 32.906-18.216 51.871.239 5.637-4.136 10.4-9.773 10.639-.001 0-.002 0-.003 0z"></path><circle cx="234.955" cy="183.866" r="10.215"></circle><circle cx="30.647" cy="316.666" r="10.215"></circle><circle cx="388.186" cy="265.589" r="10.215"></circle><circle cx="429.048" cy="306.451" r="10.215"></circle><path d="m493.702 326.881c-16.862-.365-33.55 3.467-48.563 11.153-12.317 6.474-26.094 9.669-40.004 9.278-13.873.395-27.615-2.785-39.904-9.233-33.608-14.732-53.047-50.28-47.316-86.525 1.355-11.241 6.816-21.586 15.333-29.045 6.357-5.905 14.936-8.811 23.573-7.985 9.268 2.336 17.376 7.949 22.825 15.801 1.823 2.788 4.891 4.512 8.22 4.617 3.314.045 6.458-1.468 8.491-4.086 12.709-15.91 14.755-37.848 5.21-55.835-15.697-31.368-58.014-52.448-105.321-52.448-36.931 0-105.656 8.459-150.996 65.128-21.684 25.922-32.943 58.988-31.584 92.756.768 17.652-5.616 34.868-17.707 47.752-11.32 12.063-27.084 18.965-43.626 19.103h-1.256c-12.662.388-25.232-2.272-36.652-7.757-5.14-2.325-11.192-.043-13.517 5.098-.598 1.324-.908 2.759-.908 4.211v2.708c-.071 30.063 13.366 58.567 36.602 77.643 24.319 19.893 56.287 27.813 87.08 21.573 5.239-.951 10.558-1.393 15.882-1.322 13.581-.258 27.021 2.795 39.158 8.897 15.26 7.829 32.21 11.79 49.359 11.534 16.856.365 33.538-3.468 48.544-11.153 12.314-6.473 26.087-9.668 39.993-9.278 13.899-.389 27.665 2.804 39.974 9.273 15.004 7.692 31.687 11.527 48.544 11.158 16.862.365 33.55-3.467 48.563-11.153 25.238-12.37 54.779-12.37 80.017 0 15.013 7.686 31.701 11.519 48.563 11.153 5.638.004 10.212-4.564 10.216-10.203 0-.027 0-.055 0-.082-.33-45.915-21.3-132.731-98.793-132.731zm48.573 113.313c-30.67-14.876-66.465-14.878-97.136-.005-12.317 6.474-26.094 9.669-40.004 9.278-13.903.391-27.673-2.804-39.984-9.278-15.002-7.687-31.681-11.52-48.533-11.153-16.859-.367-33.545 3.468-48.553 11.158-12.313 6.468-26.082 9.661-39.984 9.273-13.775.405-27.424-2.737-39.636-9.123-19.442-9.721-55.644-27.823-55.644-62.384 0-5.642-4.574-10.215-10.215-10.215-5.642 0-10.215 4.574-10.215 10.215.119 19.409 8.227 37.913 22.416 51.157-5.05.139-10.08.683-15.043 1.626-24.799 5.036-50.55-1.316-70.161-17.308-15.164-12.446-25.203-30.049-28.195-49.436 9.669 2.65 19.666 3.912 29.691 3.746h1.467c22.074-.17 43.116-9.372 58.228-25.464 15.895-16.902 24.297-39.503 23.303-62.684-1.096-28.831 8.577-57.038 27.135-79.13 37.99-47.496 94.405-57.462 135.037-57.462 45.663 0 77.126 21.334 87.035 41.156 3.825 7.024 4.773 15.26 2.644 22.969-7.165-6.655-16.108-11.085-25.743-12.754-14.421-1.616-117.637-9.55-144.902 57.133-11.676 26.057-10.374 56.096 3.512 81.045 18.505 32.951 59.307 58.126 106.483 65.707.538.087 1.082.131 1.626.13 5.642-.009 10.208-4.59 10.198-10.232-.008-5.009-3.647-9.273-8.593-10.069-41.161-6.614-76.377-27.898-91.899-55.541-10.882-19.503-11.779-43.033-2.414-63.308 16.051-39.261 53.333-48.244 82.327-48.809-10.063 10.202-16.619 23.341-18.721 37.516-7.375 45.399 16.814 90.057 58.868 108.684 14.984 7.664 31.638 11.483 48.464 11.113 16.862.365 33.55-3.467 48.563-11.153 12.461-6.523 26.394-9.719 40.452-9.278 62.723-.005 74.951 73.378 77.331 101.665-10.201-1.059-20.111-4.039-29.205-8.785z"></path></g></svg>
          Flow
        </span>
      </div>
      <div className="main-layout">
        <div className="timer-panel">
          <div style={{ width: '100%' }}>
            <div className="timer-toolbar">
              {/* Focus Time Display */}
              <div className="focus-time-display">
                <span className="focus-time-label">Today's Focus</span>
                <span className="focus-time-value">{formatFocusTime(liveSeconds)}</span>
              </div>

              <BookmarkOptions
                options={bookmarkOptions}
                onAddBookmark={handleAddBookmark}
                onAddOption={handleAddBookmarkOption}
                onEditOption={handleEditBookmarkOption}
                onDeleteOption={handleDeleteBookmarkOption}
                onToggleOption={handleToggleBookmarkOption}
                onRestoreDefaults={handleRestoreDefaultBookmarks}
              />

              <Settings
                dayStart={dayStart}
                onDayStartChange={setDayStart}
                intervalHours={intervalHours}
                onIntervalChange={setIntervalHours}
                goalSeconds={goalSeconds}
                onGoalChange={setGoalSeconds}
                liveFocusSeconds={liveSeconds}
                tasksDone={tasksDone}
                tasksTotal={tasks.length}
                periodsCompleted={periodsCompleted}
                onResetTimer={requestResetTimer}
                onResetFocus={() => setShowResetFocusDialog(true)}
              />
            </div>
            <div className="timer-card">
              <Timer
                label={tasks.length === 0 ? "Add task to get started" : tasks[currentTaskIndex]?.label || "Add Task"}
                minutes={minutes}
                seconds={seconds}
                isRunning={isRunning}
                onStart={handleStart}
                onPause={handlePause}
                onPrev={handlePrevTask}
                onNext={handleNextTask}
                onAddMinute={handleAddMinute}
                onSubtractMinute={handleSubtractMinute}
                onManageTasks={handleManageTasks}
                canScrollPrev={canScrollPrev}
                canScrollNext={canScrollNext}
                onEditTaskLabel={handleEditTaskLabel}
                onReset={requestResetTimer}
              />
            </div>
            {showTaskManager && (
              <div className="task-manager-modal-window">
                <div className="task-manager-modal-inner">
                  <TaskManager
                    tasks={tasks}
                    onAdd={handleAddTask}
                    onDelete={handleDeleteTask}
                    onEdit={handleEditTask}
                    onReorder={handleReorderTasks}
                    onResetSession={() => {
                      setShowTaskManager(false);
                      setShowResetFocusDialog(true);
                    }}
                    onClose={() => setShowTaskManager(false)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="timeline-sidebar">
          <Timeline
            bookmarks={bookmarks}
            currentHour={currentHour}
            dayStart={dayStart}
            onRemoveBookmark={handleRemoveBookmark}
          />
        </div>
      </div>

      {showResetTimerDialog && (
        <ConfirmDialog
          title="Reset timer?"
          confirmLabel="Reset"
          cancelLabel="Cancel"
          onConfirm={doResetTimer}
          onCancel={() => setShowResetTimerDialog(false)}
        >
          The current session's elapsed time will be discarded. Your accumulated Today's Focus is preserved.
        </ConfirmDialog>
      )}

      {showResetFocusDialog && (
        <ConfirmDialog
          title="Reset Today's Focus?"
          confirmLabel="Reset"
          cancelLabel="Cancel"
          onConfirm={() => { resetFocus(); setShowResetFocusDialog(false); }}
          onCancel={() => setShowResetFocusDialog(false)}
        >
          This clears today's accumulated focus time. Your tasks and bookmarks are not affected.
        </ConfirmDialog>
      )}

      <Footer />
    </div>
  );
}
