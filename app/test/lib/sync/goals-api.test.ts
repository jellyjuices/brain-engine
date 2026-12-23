import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchGoals } from "@/lib/sync/goals-api.ts";

const kept = new Map<string, unknown>();
const reply = {
  current: {} as { ok: boolean; offline?: boolean; status?: number; data?: unknown },
};

vi.mock("@/lib/sync/api.ts", () => ({ api: async () => reply.current }));
vi.mock("@/lib/storage/store.ts", () => ({
  getMeta: async (key: string) => kept.get(key),
  setMeta: async (key: string, value: unknown) => void kept.set(key, value),
}));

const health = {
  path: "goals/run-a-10k.md",
  title: "Run a 10K",
  status: "active",
  state: "active",
  backToday: false,
  percent: 40,
  done: 2,
  total: 5,
  areas: ["health"],
  recent: 1,
  subgoals: [],
  decisions: [],
};

const paint = {
  ...health,
  path: "goals/paint-a-room.md",
  title: "Paint a room",
  status: "paused",
  state: "paused",
  back: "2026-12-01",
};

describe("goals offline", () => {
  beforeEach(() => kept.clear());

  it("shows the goals from the last load when the device is offline", async () => {
    const lists = { goals: [health], stopped: [paint] };
    reply.current = { ok: true, data: lists };
    await fetchGoals();
    reply.current = { ok: false, offline: true };
    expect(await fetchGoals()).toEqual({ kind: "ready", data: lists });
  });

  it.each([
    { name: "a bare list", old: [health] },
    { name: "goals with no state", old: { goals: [{ ...health, state: undefined }], stopped: [] } },
  ])("says offline when the kept copy is $name from an old version", async ({ old }) => {
    kept.set("goals", old);
    reply.current = { ok: false, offline: true };
    expect(await fetchGoals()).toEqual({ kind: "offline" });
  });

  it("says offline when no goals were ever loaded", async () => {
    reply.current = { ok: false, offline: true };
    expect(await fetchGoals()).toEqual({ kind: "offline" });
  });
});
