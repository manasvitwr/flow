import { useEffect, useRef, useState } from "react";
import { Bookmark, SlidersHorizontal, X } from "lucide-react";
import TimeSelectorModal from "./TimeSelectorModal";
import BookmarkManager from "./BookmarkManager";
import { getBookmarkIcon } from "../utils/bookmarkIconMap";
import type { BookmarkOption } from "../types";

interface BookmarkOptionsProps {
  options: BookmarkOption[];
  onAddBookmark: (optionId: string, time: string) => void;
  onAddOption: (label: string, icon: string) => void;
  onEditOption: (id: string, updates: { label?: string; icon?: string }) => void;
  onDeleteOption: (id: string) => void;
  onToggleOption: (id: string) => void;
  onRestoreDefaults: () => void;
}

export default function BookmarkOptions({
  options,
  onAddBookmark,
  onAddOption,
  onEditOption,
  onDeleteOption,
  onToggleOption,
  onRestoreDefaults,
}: BookmarkOptionsProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [manage, setManage] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const activeOptions = options.filter((o) => o.active);

  useEffect(() => {
    if (!showOptions) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (manage) setManage(false);
        else setShowOptions(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setShowOptions(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [showOptions, manage]);

  function handleOptionClick(optionId: string) {
    setSelectedOptionId(optionId);
    setShowTimePicker(true);
    setShowOptions(false);
  }

  function handleTimeSelect(time: string) {
    if (selectedOptionId) onAddBookmark(selectedOptionId, time);
    setShowTimePicker(false);
    setSelectedOptionId(null);
  }

  function handleCancelTime() {
    setShowTimePicker(false);
    setSelectedOptionId(null);
  }

  return (
    <div className="bookmark-options" ref={rootRef}>
      <button
        className="bookmark-options-btn"
        onClick={() => {
          setManage(false);
          setShowOptions((open) => !open);
        }}
        aria-haspopup="menu"
        aria-expanded={showOptions}
      >
        Bookmark Options
        <span className="bookmark-gear">
          <Bookmark size={18} />
        </span>
      </button>

      {showOptions && (
        <div className="bookmark-popover flow-popover" role="menu">
          <div className="flow-popover-header">
            <h3 className="flow-popover-title">{manage ? "Manage Bookmarks" : "Bookmark Options"}</h3>
            <button
              className="flow-popover-close"
              aria-label="Close"
              onClick={() => {
                setShowOptions(false);
                setManage(false);
              }}
            >
              <X size={16} />
            </button>
          </div>

          {manage ? (
            <BookmarkManager
              options={options}
              onAdd={onAddOption}
              onEdit={onEditOption}
              onDelete={onDeleteOption}
              onToggle={onToggleOption}
              onRestoreDefaults={onRestoreDefaults}
            />
          ) : (
            <>
              <div className="bookmark-grid">
                {activeOptions.map((opt) => {
                  const Icon = getBookmarkIcon(opt.icon);
                  return (
                    <button
                      key={opt.id}
                      className="bookmark-icon-btn"
                      role="menuitem"
                      title={opt.label}
                      onClick={() => handleOptionClick(opt.id)}
                    >
                      <Icon size={22} />
                      <span className="bookmark-icon-label">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <button className="bookmark-manage-btn" onClick={() => setManage(true)}>
                <SlidersHorizontal size={14} />
                Manage
              </button>
            </>
          )}
        </div>
      )}

      {showTimePicker && (
        <TimeSelectorModal onClose={handleCancelTime} onSelect={handleTimeSelect} />
      )}
    </div>
  );
}
