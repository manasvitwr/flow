import React, { useState, useEffect, useRef } from "react";
import { timePicker } from "analogue-time-picker";

interface TimeSelectorModalProps {
  onClose: () => void;
  onSelect: (time: string) => void;
}

export default function TimeSelectorModal({ onClose, onSelect }: TimeSelectorModalProps) {
  const [picker, setPicker] = useState<ReturnType<typeof timePicker> | null>(null);
  const clockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (clockRef.current) {
      const timePickerInstance = timePicker({
        element: clockRef.current,
        mode: 12,
        width: "300px",
        time: { hour: 1, minute: 0 }
      });
      setPicker(timePickerInstance);
      // Dispose on unmount so the picker's document-level listeners don't leak.
      return () => timePickerInstance.dispose();
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleConfirm() {
    if (picker) {
      const timeObject = picker.getTime();
      const formattedHour = String(timeObject.hour).padStart(2, '0');
      const formattedMinute = String(timeObject.minute).padStart(2, '0');
      onSelect(`${formattedHour}:${formattedMinute}`);
    }
  }

  return (
    <div className="time-selector-overlay" onClick={onClose}>
      <div
        className="time-selector-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Select time"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>Select Time</h3>
          <button onClick={onClose} className="close-btn" aria-label="Close">&times;</button>
        </div>
        <div className="modal-content">
          <div ref={clockRef} id="clock"></div>
          <div className="button-row">
            <button className="button" onClick={handleConfirm}>Confirm Time</button>
            <button className="button cancel" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
