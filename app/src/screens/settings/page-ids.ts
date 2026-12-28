import { useRoute } from "@/hooks/use-route.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";

const ROOT = "/settings";
const PAGE_IDS = [
  "server",
  "server/agent",
  "server/agent/token",
  "server/storage",
  "devices",
  "devices/add",
  "app",
  "app/lock",
  "app/unsent",
  "privacy",
  "privacy/intake",
] as const;
const ONE_DEVICE = "devices/device";
const DEVICE_PREFIX = "devices/";
export type PageId = (typeof PAGE_IDS)[number] | typeof ONE_DEVICE;

function pageAt(rest: string): PageId | undefined {
  const page = PAGE_IDS.find((id) => id === rest);
  return page ?? (rest.startsWith(DEVICE_PREFIX) ? ONE_DEVICE : undefined);
}

export function devicePath(id: string): string {
  return `${ROOT}/${DEVICE_PREFIX}${encodeURIComponent(id)}`;
}

export function useShownDevice(): string {
  return useRoute().rest.slice(DEVICE_PREFIX.length);
}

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
  return pageAt(rest) ?? (wide ? "server" : undefined);
}
