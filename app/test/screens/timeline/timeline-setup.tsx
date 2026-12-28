import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { Toasts } from "@/components/toast/toasts.tsx";
import { timelineHref } from "@/lib/notes/model.ts";
import type { ChangeLine, Changes } from "@/lib/sync/changes-api.ts";
import { TimelineScreen } from "@/screens/timeline/timeline.tsx";
import { note } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

export const SAM = "people/sam-okafor.md";
export const HELPER_LINE = "- 2026-12-07 · Sam is now vegetarian. · by sample-model:7b";
export const FILE_LINE = "- 2026-12-02 · New address · from [Letter](../sources/letter.md)";
export const OWN_LINE = "- 2026-11-28 · Wants a small party.";

export const SAM_NOTE = note(SAM, `# Notes\n\n${HELPER_LINE}\n${FILE_LINE}\n${OWN_LINE}\n`, {
  title: "Sam Okafor",
  type: "Person",
});

function line(date: string, text: string, origin: ChangeLine["origin"]): ChangeLine {
  return { date, text, path: SAM, origin };
}

export const SAM_CHANGES: Changes = {
  lines: [
    line("2026-12-07", "Sam is now vegetarian. · by sample-model:7b", "helper"),
    line("2026-12-02", "New address · from [Letter](../sources/letter.md)", "file"),
    line("2026-11-28", "Wants a small party.", "you"),
    line("2026-11-20", "Done: Buy Sam a gift", "you"),
  ],
  since: "2026-11-28",
  after: 2,
};

export type Routes = Record<string, () => Response>;

export function serve(routes: Routes) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url.split("?")[0]}`;
      return routes[key]?.() ?? reply(404, { error: "No" });
    }),
  );
}

export function serveChanges(changes: Changes = SAM_CHANGES, more: Routes = {}) {
  serve({ "GET /api/changes": () => reply(200, changes), ...more });
}

export function sent(method: string, path: string): unknown[] {
  const calls = vi.mocked(fetch).mock.calls as unknown as [string, RequestInit | undefined][];
  return calls
    .filter(([url, init]) => url === path && init?.method === method)
    .map(([, init]) => JSON.parse(String(init?.body)));
}

export function drawTimeline() {
  history.replaceState(null, "", timelineHref(SAM));
  render(
    <>
      <TimelineScreen />
      <Toasts />
    </>,
  );
}

export function rowOf(title: string) {
  return screen.getByText(title).closest("li")!;
}
