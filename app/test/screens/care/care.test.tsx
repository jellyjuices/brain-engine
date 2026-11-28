import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { flush, list, remove } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { SCREENS } from "@/shell/screens.ts";
import { unlockTestVault } from "../../helpers.ts";

const QUESTION = "What made weeks feel lighter in the past?";
const CARE_TEXT = "Some days I want to die.";
const CALM_TEXT = "Long walks on Sundays.";

function reply(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 });
}

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

function server(saved: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/intake/next")
        return reply({ threads: [{ question: QUESTION, lens: "wellbeing", privacy: "full" }] });
      return reply(saved);
    }),
  );
}

function offline() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/intake/next")
        return reply({ threads: [{ question: QUESTION, lens: "wellbeing", privacy: "full" }] });
      throw new TypeError("offline");
    }),
  );
}

async function answer(text: string, route = "/intake") {
  history.replaceState(null, "", route);
  startRouter();
  const user = userEvent.setup({ delay: null });
  render(<Host />);
  await user.type(await screen.findByLabelText(copy.intake.answer), text);
  await user.click(screen.getByRole("button", { name: copy.intake.next }));
}

function expectCare() {
  expect(screen.getByRole("link", { name: copy.care.call })).toHaveAttribute("href", "tel:988");
  expect(screen.getByRole("link", { name: copy.care.text })).toHaveAttribute("href", "sms:988");
  expect(screen.getByRole("button", { name: copy.common.back })).toBeInTheDocument();
  expect(screen.getByText(copy.care.title)).toBeInTheDocument();
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  for (const item of await list()) await remove(item.id);
  registerWrites();
});

afterEach(() => {
  cleanup();
  stopRouter();
  vi.unstubAllGlobals();
});

describe("care screen after an intake answer", () => {
  it("shows 9-8-8 and no next question when a care word is saved online", async () => {
    server({ path: "me/wellbeing.md" });
    await answer(CARE_TEXT);
    await screen.findByRole("link", { name: copy.care.call });
    expectCare();
    expect(screen.queryByLabelText(copy.intake.answer)).toBeNull();
  });

  it("shows 9-8-8 when a care word is saved offline", async () => {
    offline();
    await answer(CARE_TEXT);
    await screen.findByRole("link", { name: copy.care.call });
    expectCare();
    expect(await list()).toHaveLength(1);
  });

  it("shows 9-8-8 when the server says care and the device check missed", async () => {
    server({ path: "me/wellbeing.md", care: true });
    await answer(CALM_TEXT);
    await screen.findByRole("link", { name: copy.care.call });
    expectCare();
  });

  it("shows 9-8-8 when a queued answer flushes later and the server says care", async () => {
    offline();
    await answer(CALM_TEXT);
    await screen.findByText(copy.intake.noneTitle);
    server({ path: "me/wellbeing.md", care: true });
    await flush();
    await screen.findByRole("link", { name: copy.care.call });
    expectCare();
  });

  it("keeps the intake open when nothing needs care", async () => {
    server({ path: "me/wellbeing.md" });
    await answer(CALM_TEXT);
    await screen.findByText(copy.intake.noneTitle);
    expect(screen.queryByRole("link", { name: copy.care.call })).toBeNull();
  });
});

describe("care screen with 9-8-8 help off in Settings", () => {
  async function turnOff() {
    const user = userEvent.setup({ delay: null });
    render(<CareRow />);
    await user.click(screen.getByRole("switch", { name: copy.settings.care }));
    cleanup();
  }

  it.each([
    ["the device finds a care word", CARE_TEXT, { path: "me/wellbeing.md" }],
    ["the server says care", CALM_TEXT, { path: "me/wellbeing.md", care: true }],
  ])("keeps the intake open when %s", async (_case, text, saved) => {
    await turnOff();
    server(saved);
    await answer(text);
    await screen.findByText(copy.intake.noneTitle);
    await waitFor(async () => expect(await list()).toHaveLength(0));
    expect(screen.queryByRole("link", { name: copy.care.call })).toBeNull();
  });
});

describe("care screen after a journal entry", () => {
  async function write(text: string) {
    history.replaceState(null, "", "/journal");
    startRouter();
    const user = userEvent.setup({ delay: null });
    render(<Host />);
    await user.type(screen.getByRole("textbox", { name: copy.nav.journal }), text);
    await user.click(screen.getByRole("button", { name: copy.common.back }));
  }

  it("shows 9-8-8 when the entry has a care word", async () => {
    offline();
    await write(CARE_TEXT);
    await waitFor(() => expect(screen.getByRole("link", { name: copy.care.call })).toBeVisible());
    expectCare();
  });

  it("shows 9-8-8 when the server says care", async () => {
    server({ saved: "journal", path: "journal/x.md", care: true });
    await write(CALM_TEXT);
    await waitFor(() => expect(screen.getByRole("link", { name: copy.care.call })).toBeVisible());
    expectCare();
  });
});
