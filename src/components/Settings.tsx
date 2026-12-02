import { useEffect, useMemo, useRef, useState } from "react";
import { Settings as SettingsIcon, X } from "lucide-react";
import Select from "./Select";
import { formatFocusTime, formatHourLabel } from "../utils/timerUtils";

const DAY_START_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: String(i),
  label: formatHourLabel(i),
}));

const INTERVAL_OPTIONS = [
  { value: "24", label: "Every 24 hours" },
  { value: "48", label: "Every 48 hours" },
];

const GOAL_OPTIONS = [
  { value: String(1 * 3600), label: "1 hour" },
  { value: String(2 * 3600), label: "2 hours" },
  { value: String(3 * 3600), label: "3 hours" },
  { value: String(4 * 3600), label: "4 hours" },
  { value: String(6 * 3600), label: "6 hours" },
  { value: String(8 * 3600), label: "8 hours" },
];

interface SettingsProps {
  dayStart: number;
  onDayStartChange: (hour: number) => void;
  intervalHours: number;
  onIntervalChange: (hours: number) => void;
  goalSeconds: number;
  onGoalChange: (seconds: number) => void;
  liveFocusSeconds: number;
  tasksDone: number;
  tasksTotal: number;
  periodsCompleted: number;
  onResetTimer: () => void;
  onResetFocus: () => void;
}

export default function Settings({
  dayStart,
  onDayStartChange,
  intervalHours,
  onIntervalChange,
  goalSeconds,
  onGoalChange,
  liveFocusSeconds,
  tasksDone,
  tasksTotal,
  periodsCompleted,
  onResetTimer,
  onResetFocus,
}: SettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [isOpen]);

  const pct = goalSeconds > 0 ? Math.min(100, Math.round((liveFocusSeconds / goalSeconds) * 100)) : 0;
  const remaining = Math.max(0, goalSeconds - liveFocusSeconds);

  // Always offer a matching option for the current goal, even if it isn't one
  // of the presets (e.g. a persisted custom value), so the menu never lies.
  const goalOptions = useMemo(() => {
    const list = [...GOAL_OPTIONS];
    if (!list.some((o) => o.value === String(goalSeconds))) {
      list.push({ value: String(goalSeconds), label: formatFocusTime(goalSeconds) });
    }
    return list;
  }, [goalSeconds]);

  return (
    <div className="settings" ref={rootRef}>
      <button
        type="button"
        className={`settings-btn ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Settings"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="Settings"
      >
        <SettingsIcon size={18} />
      </button>

      {isOpen && (
        <div className="settings-popover flow-popover" role="dialog" aria-label="Settings">
          <div className="flow-popover-header">
            <h3 className="flow-popover-title">Settings</h3>
            <button
              type="button"
              className="flow-popover-close"
              aria-label="Close settings"
              onClick={() => setIsOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          <div className="settings-body">
            <div className="settings-field">
              <label>Start of day</label>
              <Select
                value={String(dayStart)}
                options={DAY_START_OPTIONS}
                onChange={(v) => onDayStartChange(Number(v))}
                ariaLabel="Start of day"
              />
            </div>

            <div className="settings-field">
              <label>Focus resets</label>
              <Select
                value={String(intervalHours)}
                options={INTERVAL_OPTIONS}
                onChange={(v) => onIntervalChange(Number(v))}
                ariaLabel="Focus reset interval"
              />
            </div>

            <div className="settings-field">
              <label>Daily goal</label>
              <Select
                value={String(goalSeconds)}
                options={goalOptions}
                onChange={(v) => onGoalChange(Number(v))}
                ariaLabel="Daily focus goal"
              />
            </div>

            <div className="settings-divider" />

            <div className="goal-block">
              <div className="goal-row">
                <span className="goal-num">{formatFocusTime(liveFocusSeconds)}</span>
                <span className="goal-of">of {formatFocusTime(goalSeconds)} goal</span>
              </div>
              <div className="goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                <span className="goal-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="goal-meta">
                <span>{formatFocusTime(remaining)} remaining</span>
                <span>{pct}%</span>
              </div>
              <div className="goal-meta goal-meta-sub">
                <span>{tasksDone}/{tasksTotal} tasks done</span>
                <span>{periodsCompleted} periods completed</span>
              </div>
            </div>

            <div className="settings-divider" />

            <div className="settings-actions">
              <button type="button" className="settings-action" onClick={onResetTimer}>
                Reset timer
              </button>
              <button type="button" className="settings-action settings-action-danger" onClick={onResetFocus}>
                Reset focus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
