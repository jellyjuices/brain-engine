import { useRoute } from "@/hooks/use-route.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";

const ROOT = "/settings";
const PAGE_IDS = [
  "server",
  "server/agent",
  "server/agent/token",
  "server/storage",
  "app",
  "app/lock",
  "app/unsent",
] as const;
export type PageId = (typeof PAGE_IDS)[number];

export function pagePath(page: PageId): string {
  return `${ROOT}/${page}`;
}

export function isDeep(page: PageId): boolean {
  return page.includes("/");
}

export function parentPath(page: PageId): string {
  return isDeep(page) ? `${ROOT}/${page.slice(0, page.lastIndexOf("/"))}` : ROOT;
}

export function useShownPage(): PageId | undefined {
  const { rest } = useRoute();
  const wide = useShellLayout() === "wide";
  return PAGE_IDS.find((page) => page === rest) ?? (wide ? "server" : undefined);
}
