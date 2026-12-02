import {
  Activity,
  Book,
  Briefcase,
  Code,
  Coffee,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Leaf,
  Moon,
  Pencil,
  Sparkles,
  Star,
  Sun,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// Maps each bookmark icon key to its lucide component. Kept separate from the
// key list so validation logic stays free of the React/lucide dependency.
export const BOOKMARK_ICON_LIBRARY: Record<string, LucideIcon> = {
  coffee: Coffee,
  gym: Dumbbell,
  sleep: Moon,
  wake: Sun,
  book: Book,
  briefcase: Briefcase,
  code: Code,
  pencil: Pencil,
  heart: Heart,
  leaf: Leaf,
  sparkles: Sparkles,
  star: Star,
  target: Target,
  flame: Flame,
  activity: Activity,
  footprints: Footprints,
};

export function getBookmarkIcon(key: string): LucideIcon {
  return BOOKMARK_ICON_LIBRARY[key] ?? BOOKMARK_ICON_LIBRARY.coffee;
}
