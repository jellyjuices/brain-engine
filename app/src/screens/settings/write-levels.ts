import {
  ArticleIcon,
  ListBulletsIcon,
  ProhibitIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import type { WriteLevel } from "@/lib/sync/privacy-api.ts";

export interface WriteOption {
  id: WriteLevel;
  icon: PhosphorIcon;
  title: string;
  sub: string;
}

const { levels } = copy.privacy.intake;

export const WRITE_LEVELS: WriteOption[] = [
  { id: "full", icon: ArticleIcon, ...levels.full },
  { id: "headline", icon: ListBulletsIcon, ...levels.headline },
  { id: "skip", icon: ProhibitIcon, ...levels.skip },
];

export function levelSummary(parts: { level: WriteLevel }[]): string {
  return WRITE_LEVELS.map(({ id, title }) => ({
    title,
    count: parts.filter(({ level }) => level === id).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ title, count }) => `${title} ${count}`)
    .join(" · ");
}
