import { screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import type { Group, GroupsResponse } from "@shared/groups/index.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { copy } from "@/content/index.ts";
import { note } from "./helpers.ts";

export async function emptyOutbox() {
  for (const item of await list()) await remove(item.id);
}

export function keepBox(text: string): HTMLElement {
  return screen.getByRole("checkbox", { name: copy.found.keep(text) });
}

export async function untick(user: ReturnType<typeof userEvent.setup>, texts: string[]) {
  for (const text of texts) await user.click(keepBox(text));
}

export const ENTRY = "journal/2026-11-23-0815-walk-after-work.md";
export const SPLIT_ID = "5e1a9c3b";
export const ANSWER_ID = "7c3d2e1f";
export const TODO_ID = "a1f0c2d4";
export const FACT_ID = "b2e1d3c5";
export const HEAVY = "What has felt heavy this week?";

export const sam = note("people/sam.md", "# Notes\n", {
  type: "Person",
  title: "Sam",
  meta: { type: "Person", areas: ["relationships"] },
});
export const park = note("places/riverside-park.md", "# Notes\n", {
  type: "Place",
  title: "Riverside Park",
  meta: { type: "Place", areas: ["health"] },
});
export const money = note("areas/money.md", "# Notes\n", { type: "Area", title: "Money" });
export const home = note("areas/home.md", "# Notes\n", { type: "Area", title: "Home" });

export function journal(path = ENTRY, title = "Walk after work", date = "2026-11-23T08:15") {
  return note(path, "Walked the river path after work. Ask Sam for the trail map.", {
    type: "Journal",
    title,
    modified: `${date}:00Z`,
    meta: { type: "Journal", title, date, sorted: false },
  });
}

export function capture(path: string, text: string, modified: string) {
  return note(path, text, { type: "Capture", title: text, modified });
}

export function splitGroup(over: Partial<Group> = {}): Group {
  return {
    id: SPLIT_ID,
    kind: "split",
    source: { note: ENTRY, title: "Walk after work" },
    state: "ready",
    run: 1,
    made: "2026-11-23T08:15:20",
    by: "sample-model:7b",
    items: [
      {
        id: TODO_ID,
        kind: "todo",
        text: "Ask Sam for the trail map",
        into: sam.path,
        subject: "Sam",
        when: "someday",
        check: true,
        from: "Ask Sam for the trail map.",
      },
      {
        id: FACT_ID,
        kind: "fact",
        text: "The river path is lit until 9",
        into: park.path,
        subject: "Riverside Park",
        check: false,
        from: "Walked the river path after work.",
      },
    ],
    ...over,
  };
}

export const ENRICH_ID = "3f9a1b7d";
export const SHED_FILE = "resources/shed-plan.md";

export function enrichGroup(over: Partial<Group> = {}): Group {
  return {
    id: ENRICH_ID,
    kind: "enrich",
    source: { note: SHED_FILE, title: "Shed plan" },
    state: "ready",
    run: 1,
    made: "2026-11-26T10:00:00",
    by: "sample-model:7b",
    items: [
      {
        id: FACT_ID,
        kind: "fact",
        text: "The river path is lit until 9",
        into: park.path,
        subject: "Riverside Park",
        check: false,
        from: "Walked the river path after work.",
      },
    ],
    ...over,
  };
}

export function answerGroup(over: Partial<Group> = {}): Group {
  return {
    id: ANSWER_ID,
    kind: "intake_summary",
    source: {
      note: "me/now.md",
      title: "Now",
      lens: "now",
      question: HEAVY,
      line: "Money worries and the move.",
    },
    state: "ready",
    run: 1,
    made: "2026-11-24T19:02:00",
    items: [
      {
        id: "c4a5b6d7",
        kind: "todo",
        text: "Call the bank about the mortgage",
        into: money.path,
        subject: "Money",
        check: false,
        from: "Money worries.",
      },
      {
        id: "d8e9f0a1",
        kind: "note",
        text: "I feel tired of the boxes",
        into: home.path,
        subject: "Home",
        check: false,
        from: "The move.",
      },
      { id: "e2f3a4b5", kind: "goal_idea", text: "Save for a trip", check: false, from: "A trip." },
    ],
    ...over,
  };
}

export function heldReply() {
  const gate = {
    promise: Promise.resolve(new Response()),
    resolve: (_reply: Response) => undefined as void,
  };
  gate.promise = new Promise<Response>((done) => {
    gate.resolve = done;
  });
  return gate;
}

interface Call {
  url: string;
  body?: unknown;
}

export function groupsServer(start: GroupsResponse) {
  const calls: Call[] = [];
  const replies = new Map<string, (body: unknown) => Response | Promise<Response>>();
  let groups = start;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body });
      if (url === "/api/groups") return Response.json(groups);
      const reply = replies.get(url);
      if (reply) return reply(body);
      throw new TypeError("offline");
    }),
  );
  return {
    calls,
    sent: (url: string) => calls.filter((c) => c.url === url).map((c) => c.body),
    groups: (next: GroupsResponse) => {
      groups = next;
    },
    on: (url: string, reply: (body: unknown) => Response | Promise<Response>) => {
      replies.set(url, reply);
    },
  };
}
