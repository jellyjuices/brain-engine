import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupsResponse } from "@shared/groups/index.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { resetGroups, groupsState } from "@/lib/sync/groups.ts";
import { resetNoteJobs, type NoteJob } from "@/lib/sync/note-jobs.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { FileResults } from "@/screens/note/file-results.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { groupsServer } from "../../found-helpers.ts";

const SHED = "resources/shed-plan.md";
const TITLE = "Shed plan";
const QUESTIONS_ID = "4d7e1a9c";
const JOBS_URL = `/api/jobs?note=${encodeURIComponent(SHED)}`;
const HELPER_ON: GroupsResponse = { helper: "on", groups: [] };

function questionsJob(state: NoteJob["state"]): NoteJob {
  return {
    id: QUESTIONS_ID,
    kind: "questions",
    note: SHED,
    state,
    made: "2026-12-09T09:30:00",
  };
}

function jobsReply(...jobs: NoteJob[]) {
  return () => Response.json({ helper: "on", jobs });
}

async function draw() {
  const shed = note(SHED, "# Intake\n", {
    type: "Note",
    title: TITLE,
    meta: { type: "Note", title: TITLE, asks: ["intake"] },
  });
  render(<FileResults note={shed} notes={[shed]} />);
  await waitFor(() => expect(groupsState().data).not.toBeNull());
}

beforeAll(unlockTestVault);

beforeEach(() => {
  resetSyncState();
  resetGroups();
  resetNoteJobs();
  clearToasts();
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

describe("the intake row on a resource page", () => {
  it("shows Stop while the helper writes the questions", async () => {
    const server = groupsServer(HELPER_ON);
    server.on(JOBS_URL, jobsReply(questionsJob("working")));
    await draw();

    await screen.findByRole("button", { name: copy.found.stop });

    expect(screen.getByText(copy.sort.writingQuestions)).toBeInTheDocument();
  });

  it("Stop sends the job id, says so, and the row can be tried again", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer(HELPER_ON);
    server.on(JOBS_URL, jobsReply(questionsJob("working")));
    server.on("/api/jobs/stop", () => {
      server.on(JOBS_URL, jobsReply(questionsJob("failed")));
      return Response.json({ job: questionsJob("failed") });
    });
    await draw();

    await user.click(await screen.findByRole("button", { name: copy.found.stop }));

    expect([
      server.sent("/api/jobs/stop"),
      toastSnapshot().map((t) => t.message),
      await screen.findByText(copy.found.failed),
    ]).toEqual([[{ id: QUESTIONS_ID }], [copy.found.stopped], expect.anything()]);
  });

  it("a failed job says it could not read and Try again retries it by job id", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer(HELPER_ON);
    server.on(JOBS_URL, jobsReply(questionsJob("failed")));
    server.on("/api/jobs/retry", () => {
      server.on(JOBS_URL, jobsReply(questionsJob("waiting")));
      return Response.json({ job: questionsJob("waiting") });
    });
    await draw();

    await user.click(await screen.findByRole("button", { name: new RegExp(copy.found.failed) }));

    expect([
      server.sent("/api/jobs/retry"),
      await screen.findByText(copy.sort.writingQuestions),
      screen.queryByText(copy.found.failed),
    ]).toEqual([[{ id: QUESTIONS_ID }], expect.anything(), null]);
  });

  it("a done job shows no waiting row", async () => {
    const server = groupsServer(HELPER_ON);
    server.on(JOBS_URL, jobsReply(questionsJob("done")));
    await draw();

    await screen.findByRole("button", { name: copy.sort.startIntake });

    expect(screen.queryByText(copy.sort.writingQuestions)).toBeNull();
    expect(screen.queryByRole("button", { name: copy.found.stop })).toBeNull();
  });

  it("Stop on a lapsed connection shows the offline toast", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer(HELPER_ON);
    server.on(JOBS_URL, jobsReply(questionsJob("working")));
    await draw();

    await user.click(await screen.findByRole("button", { name: copy.found.stop }));

    await waitFor(() =>
      expect(toastSnapshot().map((t) => [t.message, t.tone])).toEqual([
        [copy.states.offlineTitle, "error"],
      ]),
    );
  });
});
