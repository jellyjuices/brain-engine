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
  "plugins",
] as const;
const ONE_DEVICE = "devices/device";
const DEVICE_PREFIX = "devices/";
const ONE_PLUGIN = "plugins/plugin";
const PLUGIN_SETUP = "plugins/plugin/setup";
export type PageId =
  (typeof PAGE_IDS)[number] | typeof ONE_DEVICE | typeof ONE_PLUGIN | typeof PLUGIN_SETUP;

function pluginPageAt(rest: string): PageId | undefined {
  const [group, name, step] = rest.split("/");
  if (group !== "plugins" || !name) return undefined;
  return step === "setup" ? PLUGIN_SETUP : ONE_PLUGIN;
}

function pageAt(rest: string): PageId | undefined {
  const page = PAGE_IDS.find((id) => id === rest) ?? pluginPageAt(rest);
  return page ?? (rest.startsWith(DEVICE_PREFIX) ? ONE_DEVICE : undefined);
}

export function pluginPath(name: string): string {
  return `${ROOT}/plugins/${encodeURIComponent(name)}`;
}

export function pluginSetupPath(name: string): string {
  return `${pluginPath(name)}/setup`;
}

export function useShownPlugin(): string {
  return useRoute().rest.split("/")[1] ?? "";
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
