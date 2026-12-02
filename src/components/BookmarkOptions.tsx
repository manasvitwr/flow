import React, { useEffect, useRef, useState } from "react";
import { Bookmark, Coffee, Dumbbell, Moon, Sun, X } from "lucide-react";
import TimeSelectorModal from "./TimeSelectorModal";
import outputCompressed from '../assets/icons/output_compressed.svg';

const BOOKMARK_ICONS = [
  { type: "coffee", icon: <Coffee size={24} />, label: "Break" },
  { type: "gym", icon: <Dumbbell size={24} />, label: "Gym" },
  { type: "sleep", icon: <Moon size={24} />, label: "Sleep" },
  { type: "wake", icon: <Sun size={24} />, label: "Wake Up" },
];

export default function BookmarkOptions({ onAddBookmark, isTamagotchiMode = false }) {
  const [showOptions, setShowOptions] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showOptions) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowOptions(false); };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setShowOptions(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [showOptions]);

  function handleTypeClick(type: string) {
    setSelectedType(type);
    setShowTimePicker(true);
    setShowOptions(false);
  }

  function handleTimeSelect(time: string) {
    if (onAddBookmark && selectedType) {
      onAddBookmark(selectedType, time);
    }
    setShowTimePicker(false);
    setSelectedType(null);
  }

  function handleCancel() {
    setShowTimePicker(false);
    setSelectedType(null);
  }

  return (
    <div className="bookmark-options" ref={rootRef}>
      <button
        className="bookmark-options-btn"
        onClick={() => setShowOptions(!showOptions)}
        aria-haspopup="menu"
        aria-expanded={showOptions}
      >
        Bookmark Options
        <span className="bookmark-gear">
          {isTamagotchiMode ? (
            <img
              src={outputCompressed}
              alt="gear"
              width="35"
              height="30"
              style={{
                marginBottom: '10px',
                filter: 'drop-shadow(2px 2px 0px rgba(255, 255, 255, 0.32)) drop-shadow(0px -1px 0px rgba(0,0,0,0.5)) drop-shadow(1px 0px 0px rgba(0,0,0,0.5)) drop-shadow(-1px 0px 0px rgba(0,0,0,0.5))',
                transform: 'scale(1.05)'
              }}
            />
          ) : (
            <Bookmark size={18} />
          )}
        </span>
      </button>

      {showOptions && (
        <div className="bookmark-icons-row" role="menu">
          <button
            className="bookmark-close"
            aria-label="Close bookmark options"
            onClick={() => setShowOptions(false)}
          >
            <X size={16} />
          </button>
          {BOOKMARK_ICONS.map((bm) => (
            <button
              key={bm.type}
              className="bookmark-icon-btn"
              role="menuitem"
              title={bm.label}
              onClick={() => handleTypeClick(bm.type)}
            >
              {bm.icon}
              <span className="bookmark-icon-label">{bm.label}</span>
            </button>
          ))}
        </div>
      )}

      {showTimePicker && (
        <TimeSelectorModal
          onClose={handleCancel}
          onSelect={handleTimeSelect}
        />
      )}
    </div>
  );
}
