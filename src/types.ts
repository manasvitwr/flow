// types.ts
export interface Task {
  label: string;
  duration: number;
  startTimestamp?: number;
  completed?: boolean;
}

export interface Bookmark {
  type: string;
  hour: number;
  label: string;
}