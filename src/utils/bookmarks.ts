import type { BookmarkOption } from '../types';
import { isBookmarkIcon } from './bookmarkIcons.ts';

export const BOOKMARK_OPTIONS_KEY = 'bookmarkOptions';
export const MAX_BOOKMARK_NAME_LENGTH = 24;

// The four built-in options. Their stable ids equal their default icon keys so
// legacy timeline markers (which stored only `type`) keep resolving to the
// correct option after this schema is introduced.
export const DEFAULT_BOOKMARK_OPTIONS: BookmarkOption[] = [
  { id: 'coffee', label: 'Break', icon: 'coffee', isDefault: true, active: true },
  { id: 'gym', label: 'Gym', icon: 'gym', isDefault: true, active: true },
  { id: 'sleep', label: 'Sleep', icon: 'sleep', isDefault: true, active: true },
  { id: 'wake', label: 'Wake Up', icon: 'wake', isDefault: true, active: true },
];

export function generateBookmarkId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // crypto unavailable (older browsers or non-secure contexts)
  }
  return `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cloneDefaults(): BookmarkOption[] {
  return DEFAULT_BOOKMARK_OPTIONS.map((o) => ({ ...o }));
}

export function normalizeBookmarkName(name: string): string {
  return name.trim().slice(0, MAX_BOOKMARK_NAME_LENGTH);
}

// Centralized name validation. Returns an error message or null when valid.
export function validateBookmarkName(
  name: string,
  existing: BookmarkOption[],
  excludeId?: string
): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Name is required.';
  if (trimmed.length > MAX_BOOKMARK_NAME_LENGTH) {
    return `Name must be ${MAX_BOOKMARK_NAME_LENGTH} characters or fewer.`;
  }
  const duplicate = existing.some(
    (o) => o.id !== excludeId && o.label.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) return 'A bookmark with this name already exists.';
  return null;
}

// Parse persisted bookmark options defensively: drop malformed entries, restore
// any missing built-in definitions, and guarantee at least one active option so
// Bookmark Options can never render as an empty or broken interface.
export function parseBookmarkOptions(stored: string | null): BookmarkOption[] {
  let options: BookmarkOption[] = [];

  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const seen = new Set<string>();
        options = parsed
          .filter((o) => o && typeof o === 'object')
          .map((o) => ({
            id: typeof o.id === 'string' && o.id ? o.id : generateBookmarkId(),
            label: normalizeBookmarkName(typeof o.label === 'string' ? o.label : 'Bookmark') || 'Bookmark',
            icon: typeof o.icon === 'string' && isBookmarkIcon(o.icon) ? o.icon : 'coffee',
            isDefault: o.isDefault === true,
            active: o.active !== false,
          }))
          .filter((o) => {
            if (seen.has(o.id)) return false;
            seen.add(o.id);
            return true;
          });
      }
    } catch {
      options = [];
    }
  }

  if (options.length === 0) return cloneDefaults();

  for (const d of DEFAULT_BOOKMARK_OPTIONS) {
    if (!options.some((o) => o.id === d.id)) options.push({ ...d });
  }

  // Invariant: never leave the user with zero active options.
  if (!options.some((o) => o.active)) {
    const first = options.find((o) => o.isDefault) ?? options[0];
    first.active = true;
  }

  return options;
}
