import { DEFAULT_DURATION, MAX_SECONDS } from './timerUtils.ts';
import type { Task, Bookmark } from '../types.ts';

// Parse persisted tasks defensively. Malformed JSON, non-array payloads, and
// empty lists fall back to a single default task; individual durations are
// clamped to the timer cap so stored data can never outgrow the timer.
export function parseTasks(stored: string | null): Task[] {
  if (!stored) return [{ label: 'Enter Task', duration: DEFAULT_DURATION }];
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [{ label: 'Enter Task', duration: DEFAULT_DURATION }];
    const normalized = parsed
      .filter((t) => t && typeof t === 'object')
      .map((t) => {
        const rawDuration = Number(t.duration);
        const duration =
          Number.isFinite(rawDuration) && rawDuration > 0
            ? Math.min(rawDuration, MAX_SECONDS)
            : DEFAULT_DURATION;
        return {
          label: typeof t.label === 'string' && t.label ? t.label : 'Task',
          duration,
          ...(Number.isFinite(Number(t.startTimestamp)) ? { startTimestamp: Number(t.startTimestamp) } : {}),
          ...(t.completed === true ? { completed: true } : {}),
        };
      });
    return normalized.length > 0 ? normalized : [{ label: 'Enter Task', duration: DEFAULT_DURATION }];
  } catch {
    return [{ label: 'Enter Task', duration: DEFAULT_DURATION }];
  }
}

// Parse persisted bookmarks defensively. Non-finite or out-of-range hours are
// dropped so a corrupt value can never place a marker off the timeline.
export function parseBookmarks(stored: string | null): Bookmark[] {
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((b) => b && typeof b === 'object')
      .map((b) => ({ raw: b, hour: Number(b.hour) }))
      .filter((x) => Number.isFinite(x.hour) && x.hour >= 0 && x.hour <= 24)
      .map((x) => ({
        id: typeof x.raw.id === 'string' && x.raw.id ? x.raw.id : `bm-${Math.random().toString(36).slice(2, 10)}`,
        optionId: typeof x.raw.optionId === 'string' && x.raw.optionId ? x.raw.optionId : undefined,
        type: typeof x.raw.type === 'string' ? x.raw.type : '',
        hour: x.hour,
        label: typeof x.raw.label === 'string' ? x.raw.label : String(x.raw.type ?? ''),
      }));
  } catch {
    return [];
  }
}
