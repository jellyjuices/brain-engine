import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { IntakeScreen } from "@/screens/intake/intake.tsx";
import { unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const QUESTION = "What made weeks feel lighter in the past?";
const SECOND = "Who do you call first with good news?";
const ANSWER = "Honestly the long walks with Elena on Sundays, no phone.";

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function posted(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([url]) => url === path).map(([, init]) => JSON.parse(String(init.body)));
}

function serve(questions: string[], save = () => reply({ undo_id: "u1" })) {
  const threads = questions.map((question) => ({ question, lens: "wellbeing", privacy: "full" }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => (url === "/api/intake/next" ? reply({ threads }) : save())),
  );
}

function stubSummarizer(summary: string) {
  vi.stubGlobal("Summarizer", {
    availability: async () => "available",
    create: async () => ({ summarize: async () => summary, destroy: () => undefined }),
  });
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  registerWrites();
  vi.unstubAllGlobals();
  await clearStore();
  serve([QUESTION]);
});

afterEach(() => {
  cleanup();
  clearToasts();
});

function openIntake() {
  render(
    <>
      <IntakeScreen />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null });
}

function tap(user: ReturnType<typeof userEvent.setup>, name: string) {
  return user.click(screen.getByRole("button", { name }));
}

async function answerQuestion() {
  const user = openIntake();
  typeInto(await screen.findByLabelText(copy.intake.answer), ANSWER);
  await tap(user, copy.intake.next);
  return user;
}

describe("intake screen", () => {
  it("offers the phone's short line and saves it as written by Gemini Nano", async () => {
    stubSummarizer("Long walks with Elena help.");
    await answerQuestion();
    await screen.findByText(copy.intake.noneTitle);
    expect(posted("/api/intake/save")).toMatchObject([
      {
        lens: "wellbeing",
        question: QUESTION,
        line: "Long walks with Elena help.",
        raw: ANSWER,
        by: "gemini-nano",
      },
    ]);
  });

  it("saves the full answer as the line, written by the owner, when the device can't summarize", async () => {
    await answerQuestion();
    await screen.findByText(copy.intake.noneTitle);
    expect(posted("/api/intake/save")).toMatchObject([{ line: ANSWER, raw: ANSWER, by: "owner" }]);
  });

  it("Skip with words sends nothing, and the words are in the box when intake opens again", async () => {
    serve([QUESTION, SECOND]);
    const user = openIntake();
    typeInto(await screen.findByLabelText(copy.intake.answer), ANSWER);
    await tap(user, copy.intake.skip);
    expect(await screen.findByRole("heading", { name: SECOND })).toBeVisible();
    expect(screen.getByLabelText(copy.intake.answer).textContent).toBe("");
    expect(posted("/api/intake/skip")).toEqual([]);
    cleanup();
    openIntake();
    expect(await screen.findByRole("heading", { name: QUESTION })).toBeVisible();
    expect(screen.getByLabelText(copy.intake.answer)).toHaveTextContent(ANSWER);
  });

  it("Done counts a saved answer, and Undo takes it out of the count", async () => {
    serve([QUESTION, SECOND]);
    const user = await answerQuestion();
    await screen.findByRole("heading", { name: SECOND });
    await tap(user, copy.common.done);
    expect(screen.getByRole("heading", { name: copy.intake.saved(1) })).toBeVisible();
    await user.click(await screen.findByRole("button", { name: new RegExp(copy.common.undo) }));
    expect(await screen.findByRole("heading", { name: copy.intake.onlyKept })).toBeVisible();
    expect(screen.getByText(QUESTION)).toBeVisible();
  });

  it("a refused answer is not in the count, and Keep going shows its words again", async () => {
    serve([QUESTION], () => reply({ error: "No." }, 400));
    const user = await answerQuestion();
    await waitFor(() => expect(posted("/api/intake/save")).toHaveLength(1));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: copy.intake.next })).toBeEnabled(),
    );
    await tap(user, copy.common.done);
    expect(screen.getByRole("heading", { name: copy.intake.onlyKept })).toBeVisible();
    await tap(user, copy.intake.keepGoing);
    expect(screen.getByLabelText(copy.intake.answer)).toHaveTextContent(ANSWER);
  });

  it("a server error then Try again asks the home server again and shows the question", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ error: "Boom" }, 500))
      .mockResolvedValue(
        reply({ threads: [{ question: QUESTION, lens: "wellbeing", privacy: "full" }] }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const user = openIntake();
    await user.click(await screen.findByRole("button", { name: copy.common.tryAgain }));
    expect(await screen.findByText(QUESTION)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("no connection says the home server is out of reach", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    openIntake();
    expect(await screen.findByText(copy.common.noServer)).toBeInTheDocument();
  });
});
