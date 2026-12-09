import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { applyChange, resetChanges, undoChange } from "@/lib/sync/changes.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, NOW, settleSync, unlockTestVault } from "../../helpers.ts";

const PATH = "areas/fitness.md";
const PLAN = "- [ ] Make a sample plan · due 2026-11-05";
const plan = makeTodo({ text: "Make a sample plan", path: PATH, subject: "Fitness" });
const urgent = makeTodo({
  text: "Make a sample plan",
  path: PATH,
  subject: "Fitness",
  priority: "high",
});

function offline() {
  return vi.fn().mockRejectedValue(new TypeError("offline"));
}
function landing(answer: unknown) {
  return vi.fn().mockImplementation(async () => new Response(JSON.stringify(answer)));
}
function sent() {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.map(([path, init]) => [path, JSON.parse(String(init.body))]);
}
async function body() {
  return (await getNote(PATH))!.body;
}
function fitness(line: string) {
  return note(PATH, `# To-dos\n\n${line}\n\n# Notes\n`, { type: "Area", title: "Fitness" });
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  resetSyncState();
  resetChanges();
  registerWrites();
  vi.stubGlobal("fetch", offline());
});

afterEach(async () => {
  vi.stubGlobal("fetch", offline());
  await settleSync();
});

describe("a priority pick on the to-do sheet", () => {
  it("High shows the tag on the line at once", async () => {
    await putNotes([fitness(PLAN)]);
    await applyChange(plan, { kind: "priority", level: "high" }, NOW);
    expect(await body()).toContain(`${PLAN} · priority high`);
  });

  it("Normal takes the tag off the line", async () => {
    await putNotes([fitness(`${PLAN} · priority high`)]);
    await applyChange(urgent, { kind: "priority", level: "normal" }, NOW);
    expect(await body()).not.toContain("priority");
  });

  it("Undo before the write is sent brings back the old value and queues nothing", async () => {
    await putNotes([fitness(`${PLAN} · priority low`)]);
    const change = await applyChange(plan, { kind: "priority", level: "high" }, NOW);
    expect(await undoChange(change)).toBe(true);
    expect(await body()).toContain(`${PLAN} · priority low`);
    expect(await list()).toEqual([]);
  });

  it("Undo after it landed queues an undo with the id of that change", async () => {
    vi.stubGlobal("fetch", landing({ undo_id: "9b2d4e60" }));
    await putNotes([fitness(PLAN)]);
    const change = await applyChange(plan, { kind: "priority", level: "high" }, NOW);
    await settleSync();
    vi.stubGlobal("fetch", offline());
    expect(await undoChange(change)).toBe(true);
    expect((await list()).map((i) => [i.kind, i.payload])).toEqual([["undo", { id: "9b2d4e60" }]]);
    expect(await body()).not.toContain("priority");
  });

  it("offline, it waits in the outbox as one edit-todo write with the level", async () => {
    await putNotes([fitness(PLAN)]);
    await applyChange(plan, { kind: "priority", level: "low" }, NOW);
    expect((await list()).map((i) => [i.kind, i.payload])).toEqual([
      ["edit-todo", { ref: `${PATH}::Make a sample plan`, priority: "low" }],
    ]);
  });

  it("online, it posts the level to the edit route", async () => {
    vi.stubGlobal("fetch", landing({}));
    await putNotes([fitness(PLAN)]);
    await applyChange(plan, { kind: "priority", level: "normal" }, NOW);
    await flush();
    expect(sent()).toEqual([
      ["/api/edit-todo", { ref: `${PATH}::Make a sample plan`, priority: "normal" }],
    ]);
  });

  it("an event takes no priority on the local copy", async () => {
    const event = note("events/checkup.md", "# Prep\n", {
      title: "A sample event",
      meta: { type: "Event", date: NOW, status: "upcoming" },
    });
    await putNotes([event]);
    const checkup = makeTodo({
      text: "A sample event",
      path: event.path,
      subject: "A sample event",
      kind: "event",
      ref: event.path,
    });
    await applyChange(checkup, { kind: "priority", level: "high" }, NOW);
    expect(await getNote(event.path)).toEqual(event);
  });
});
