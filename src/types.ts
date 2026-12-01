// types.ts
export interface Task {
  label: string;
  duration: number;
  startTimestamp?: number;
}

export interface Bookmark {
  type: string;
  hour: number;
  label: string;
}