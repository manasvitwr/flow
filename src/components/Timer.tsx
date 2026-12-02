import React, { useState, useEffect, useRef } from "react";
import { MoreVertical, Maximize2 } from "lucide-react";
import "./fullscreen.css";

interface TimerProps {
  label: string;
  minutes: string;
  seconds: string;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onAddMinute: () => void;
  onSubtractMinute: () => void;
  onManageTasks: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  onEditTaskLabel: (label: string) => void;
  onReset: () => void;
}

type FullscreenElement = HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> };
type FullscreenDocument = Document & { webkitExitFullscreen?: () => Promise<void> };

export default function Timer({
  label, minutes, seconds, isRunning,
  onStart, onPause, onPrev, onNext,
  onAddMinute, onSubtractMinute, onManageTasks,
  canScrollPrev, canScrollNext, onEditTaskLabel, onReset
}: TimerProps) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [editValue, setEditValue] = useState(label);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const timerCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setEditValue(label); }, [label]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const handleLabelBlur = () => {
    setEditingLabel(false);
    if (editValue !== label && onEditTaskLabel) onEditTaskLabel(editValue);
  };

  const handleStartPause = () => {
    if (!hasStarted) setHasStarted(true);
    if (isRunning) onPause(); else onStart();
  };

  const handleReset = () => { setHasStarted(false); onReset(); };

  const toggleFullscreen = () => {
    const el = timerCardRef.current;
    if (!el) return;

    const enter = () => {
      const request = (el as FullscreenElement).requestFullscreen
        || (el as FullscreenElement).webkitRequestFullscreen;
      if (request) return request.call(el);
      return Promise.reject(new Error("Fullscreen not supported"));
    };
    const exit = () => {
      const request = (document as FullscreenDocument).exitFullscreen
        || (document as FullscreenDocument).webkitExitFullscreen;
      if (request) return request.call(document);
      return Promise.reject(new Error("Fullscreen not supported"));
    };

    Promise.resolve(isFullscreen ? exit() : enter()).catch(console.warn);
  };

  // Split into individual digit characters for label alignment
  const m0 = minutes[0], m1 = minutes[1];
  const s0 = seconds[0], s1 = seconds[1];

  return (
    <div className="timer-card" ref={timerCardRef}>

      {/* Header: spacer | task-pill (center) | manage (right) */}
      <div className="timer-header-row">
        <div className="timer-header-spacer" />
        <div
          className="task-label-pill"
          role="button"
          tabIndex={0}
          onClick={() => { setEditValue(label); setEditingLabel(true); }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEditValue(label); setEditingLabel(true); } }}
          style={{ cursor: 'pointer' }}
        >
          {editingLabel ? (
            <input value={editValue} autoFocus
              onChange={e => setEditValue(e.target.value)}
              onBlur={handleLabelBlur}
              onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
              className="task-label-input"
            />
          ) : label}
        </div>
        <div
          className="manage-tasks fg-manage"
          role="button"
          tabIndex={0}
          onClick={onManageTasks}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onManageTasks(); } }}
        >
          Manage Tasks <MoreVertical size={18} />
        </div>
      </div>

      {/* Main row: ‹ | controls | digit-grid | +/- | › */}
      <div className="timer-main-row">
        <button className="timer-arrow" onClick={onPrev} disabled={!canScrollPrev} aria-label="Previous Task">‹</button>

        <div className="timer-controls-col">
          <button className="timer-start" onClick={handleStartPause}>{isRunning ? "Pause" : "Start"}</button>
          {hasStarted && <button className="timer-start" onClick={handleReset}>Reset</button>}
        </div>

        {/* digit-group: big numbers + labels anchored under ones digits */}
        <div className="digit-group">
          <div className="digit-grid">
            {/* Row 1 – digits */}
            <span className="digit">{m0}</span>
            <span className="digit">{m1}</span>
            <span className="d-colon">:</span>
            <span className="digit">{s0}</span>
            <span className="digit">{s1}</span>
            {/* Row 2 – labels: col 2 = Minutes, col 5 = Seconds */}
            <span className="lbl-fill" />
            <span className="lbl-text">Minutes</span>
            <span className="lbl-fill" />
            <span className="lbl-fill" />
            <span className="lbl-text">Seconds</span>
          </div>
        </div>

        <div className="timer-plusminus">
          <button className="timer-plus" onClick={onAddMinute} aria-label="Add one minute">+</button>
          <button className="timer-minus" onClick={onSubtractMinute} aria-label="Subtract one minute">−</button>
        </div>

        <button className="timer-arrow" onClick={() => canScrollNext ? onNext() : onManageTasks()} aria-label="Next Task">›</button>
      </div>

      <button className="fullscreen-btn bottom-right" onClick={toggleFullscreen} aria-label="Toggle Fullscreen" title="Toggle Fullscreen">
        <Maximize2 size={22} />
      </button>
    </div>
  );
}
