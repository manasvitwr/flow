// types.ts
export interface Task {
  label: string;
  duration: number;
  startTimestamp?: number;
  completed?: boolean;
}

// A selectable bookmark type shown in the Bookmark Options menu. `id` is a
// stable identifier independent of the display name so renaming never breaks
// references; `icon` is a key into the shared icon library.
export interface BookmarkOption {
  id: string;
  label: string;
  icon: string;
  isDefault: boolean;
  active: boolean;
}

// A marker placed on the daily timeline. It references the bookmark option it
// came from via `optionId` while also snapshotting `type` (icon key) and
// `label` so the marker still renders if the option is later removed.
export interface Bookmark {
  id?: string;
  optionId?: string;
  type: string;
  hour: number;
  label: string;
}