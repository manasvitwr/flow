import { useEffect, useId, useRef, useState } from "react";
import { Settings as SettingsIcon, X } from "lucide-react";
import { formatHourLabel } from "../utils/timerUtils";

const DAY_START_OPTIONS = Array.from({ length: 24 }, (_, i) => i);

interface SettingsProps {
  dayStart: number;
  onDayStartChange: (hour: number) => void;
}

export default function Settings({ dayStart, onDayStartChange }: SettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectId = useId();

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
        <div className="settings-popover" role="dialog" aria-label="Settings">
          <div className="settings-header">
            <h3>Settings</h3>
            <button
              type="button"
              className="settings-close"
              aria-label="Close settings"
              onClick={() => setIsOpen(false)}
            >
              <X size={16} />
            </button>
          </div>
          <div className="settings-field">
            <label htmlFor={selectId}>Start of day</label>
            <select
              id={selectId}
              value={dayStart}
              onChange={(e) => onDayStartChange(Number(e.target.value))}
            >
              {DAY_START_OPTIONS.map((h) => (
                <option key={h} value={h}>{formatHourLabel(h)}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
