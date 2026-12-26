import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PluginCard } from "@/components/plugin-card/plugin-card.tsx";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

const calendar = { title: "Calendar feed", does: "Shows your dated to-dos in your calendar app." };
const { connected, broken, planned } = copy.plugins.states;

const cases = [
  { state: "connected", words: connected },
  { state: "broken", words: broken },
  { state: "planned", words: planned },
  { state: "available", words: "" },
] as const;

describe("PluginCard", () => {
  it.each(cases)("is one button that says in words that it is $state", ({ state, words }) => {
    render(<PluginCard {...calendar} state={state} onClick={vi.fn()} />);
    expect(screen.getByRole("button").textContent).toBe(calendar.title + calendar.does + words);
  });

  it("opens the plugin with a tap on its words", async () => {
    const open = vi.fn();
    render(<PluginCard {...calendar} state="available" onClick={open} />);
    await userEvent.setup().click(screen.getByText(calendar.does));
    expect(open).toHaveBeenCalledOnce();
  });
});
