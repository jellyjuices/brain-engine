import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { AddScreen } from "@/screens/add/add.tsx";

const QUESTION = { question: "What three words say who you are?", lens: "now" };
const DUMP = { key: "dump", name: "Brain dump", questions: [] };
const NOW = { key: "now", name: "Now", questions: [QUESTION] };

function reply(body: unknown) {
  return async () => new Response(JSON.stringify({ threads: [QUESTION], ...body! }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Intake row on the Add page", () => {
  it.each([
    {
      when: "a phase has a question",
      fetch: reply({ track: "self", tracks: { self: [DUMP, NOW], work: [] } }),
      sub: copy.intake.startsAt("Now"),
    },
    {
      when: "only the other track has a question",
      fetch: reply({ track: "work", tracks: { self: [NOW], work: [DUMP] } }),
      sub: copy.intake.startsAt("Now"),
    },
    {
      when: "both tracks are covered",
      fetch: reply({ track: "self", tracks: { self: [DUMP], work: [] } }),
      sub: copy.intake.coveredBoth,
    },
    { when: "the reply has no tracks", fetch: reply({}), sub: copy.add.intakeHint },
    {
      when: "the device is offline",
      fetch: () => Promise.reject(new TypeError("offline")),
      sub: copy.add.intakeHint,
    },
  ])("says where the intake starts when $when", async ({ fetch, sub }) => {
    vi.stubGlobal("fetch", vi.fn(fetch));
    await act(async () => void render(<AddScreen />));
    expect(await screen.findByText(sub)).toBeVisible();
  });
});
