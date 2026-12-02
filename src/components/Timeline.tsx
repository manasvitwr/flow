import { Coffee, Dumbbell, Moon, Sun } from "lucide-react";
import Avatar from "./Avatar";
import { formatHourLabel, offsetHour } from "../utils/timerUtils";
import type { Bookmark } from "../types";

const ICONS = {
  coffee: <Coffee size={14} />, gym: <Dumbbell size={14} />, sleep: <Moon size={14} />, wake: <Sun size={14} />
};

interface TimelineProps {
  bookmarks?: Bookmark[];
  currentHour: number;
  dayStart?: number;
  onRemoveBookmark?: (id: string) => void;
}

export default function Timeline({
  bookmarks = [],
  currentHour,
  dayStart = 0,
  onRemoveBookmark,
}: TimelineProps) {
  const ticks = Array.from({ length: 8 }, (_, i) => (dayStart + i * 3) % 24);

  return (
    <div className="timeline-outer">
      <div className="timeline-label">Your Day</div>
      <div className="timeline-bar">
        {/* Ticks span the whole track so labels share one right-aligned column,
            with a fixed gap from the centered track. */}
        {ticks.map((h) => (
          <div key={h} className="timeline-tick" style={{ top: `${(offsetHour(h, dayStart) / 24) * 100}%` }}>
            <span className="timeline-hour">{formatHourLabel(h)}</span>
          </div>
        ))}
        <div className="timeline-avatar" style={{ top: `${(offsetHour(currentHour, dayStart) / 24) * 100}%` }}>
          <span className="timeline-you">You</span>
          <Avatar />
        </div>
        {bookmarks.map((bm) => (
          <div
            key={bm.id ?? bm.hour}
            className="timeline-bookmark"
            role="button"
            tabIndex={0}
            style={{ top: `${(offsetHour(bm.hour, dayStart) / 24) * 100}%`, cursor: 'pointer' }}
            title={bm.label || bm.type}
            aria-label={`Remove ${bm.label || bm.type} bookmark`}
            onClick={() => { if (onRemoveBookmark && bm.id) onRemoveBookmark(bm.id); }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && onRemoveBookmark && bm.id) {
                e.preventDefault();
                onRemoveBookmark(bm.id);
              }
            }}
          >
            {ICONS[bm.type]}
          </div>
        ))}
      </div>
    </div>
  );
}
