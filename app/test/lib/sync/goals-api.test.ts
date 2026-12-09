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
  percent: 40,
  done: 2,
  total: 5,
  areas: ["health"],
  recent: 1,
  subgoals: [],
  decisions: [],
};

describe("goals offline", () => {
  beforeEach(() => kept.clear());

  it("shows the goals from the last load when the device is offline", async () => {
    reply.current = { ok: true, data: { goals: [health] } };
    await fetchGoals();
    reply.current = { ok: false, offline: true };
    expect(await fetchGoals()).toEqual({ kind: "ready", data: [health] });
  });

  it("says offline when no goals were ever loaded", async () => {
    reply.current = { ok: false, offline: true };
    expect(await fetchGoals()).toEqual({ kind: "offline" });
  });
});
