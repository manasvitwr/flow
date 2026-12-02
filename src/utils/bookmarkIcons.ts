// The canonical icon keys used by bookmarks, kept dependency-free so it can be
// imported by pure validation/persistence logic and by the test runner. The
// actual icon components live in `bookmarkIconMap.ts`.
export const BOOKMARK_ICON_KEYS = [
  'coffee',
  'gym',
  'sleep',
  'wake',
  'book',
  'briefcase',
  'code',
  'pencil',
  'heart',
  'leaf',
  'sparkles',
  'star',
  'target',
  'flame',
  'activity',
  'footprints',
] as const;

const ICON_KEY_SET: ReadonlySet<string> = new Set(BOOKMARK_ICON_KEYS);

export function isBookmarkIcon(key: string): boolean {
  return ICON_KEY_SET.has(key);
}
