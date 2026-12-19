import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearStore } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { showsTabBar } from "@/shell/tab-bar/tab-bar-screens.ts";
import { ResourceScreen } from "@/screens/resource/resource.tsx";
import { copy } from "@/content/index.ts";
import { typeInto } from "../../live-box.ts";
import { unlockTestVault } from "../../helpers.ts";

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await Promise.all((await list()).map((item) => remove(item.id)));
});

async function queuedFiles() {
  return (await list()).map(
    (item) => item.payload as { title: string; text: string; asks?: string[] },
  );
}

describe("resource page", () => {
  it("shows the format tools, a paperclip and one Done button", () => {
    render(<ResourceScreen />);
    const names = screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(names).toEqual(
      expect.arrayContaining([
        copy.add.bold,
        copy.add.italic,
        copy.common.tag,
        copy.add.mention,
        copy.add.attach,
        copy.common.done,
      ]),
    );
  });

  it("shows Untitled as a plain grey field under the page title", () => {
    render(<ResourceScreen />);
    expect(screen.getByPlaceholderText(copy.add.untitled)).toBeTruthy();
  });

  it("the page title is Resource until there is text, then its first 6 words", () => {
    render(<ResourceScreen />);
    expect(screen.getByRole("heading", { name: copy.add.resource })).toBeTruthy();
    typeInto(
      screen.getByRole("textbox", { name: copy.add.resourceText }),
      "one two three four five six seven",
    );
    expect(screen.getByRole("heading", { name: "one two three four five six" })).toBeTruthy();
  });

  it("the page title shows the typed title", async () => {
    const user = userEvent.setup({ delay: null });
    render(<ResourceScreen />);
    await user.type(screen.getByLabelText(copy.add.resourceTitle), "Sleep notes");
    expect(screen.getByRole("heading", { name: "Sleep notes" })).toBeTruthy();
  });

  it("Done adds the resource at once with break-up as its only ask", async () => {
    const user = userEvent.setup({ delay: null });
    render(<ResourceScreen />);
    await user.type(screen.getByLabelText(copy.add.resourceTitle), "Sleep notes");
    typeInto(
      screen.getByRole("textbox", { name: copy.add.resourceText }),
      "Magnesium before bed helps me.",
    );
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    await vi.waitFor(async () =>
      expect(await queuedFiles()).toEqual([
        { title: "Sleep notes", text: "Magnesium before bed helps me.", asks: ["split"] },
      ]),
    );
  });

  it("Done with no text queues nothing", async () => {
    const user = userEvent.setup({ delay: null });
    render(<ResourceScreen />);
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    expect(await queuedFiles()).toEqual([]);
  });

  it("an attached text file fills the box and the title", async () => {
    const user = userEvent.setup({ delay: null });
    const { container } = render(<ResourceScreen />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    await user.upload(
      input as HTMLInputElement,
      new File(["Cold showers at six."], "morning-plan.txt"),
    );
    await vi.waitFor(() =>
      expect((screen.getByLabelText(copy.add.resourceTitle) as HTMLInputElement).value).toBe(
        "morning plan",
      ),
    );
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    await vi.waitFor(async () =>
      expect(await queuedFiles()).toEqual([
        { title: "morning plan", text: "Cold showers at six.", asks: ["split"] },
      ]),
    );
  });

  it("the bottom nav is hidden on the resource page", () => {
    expect(
      showsTabBar({ name: "resource", params: new URLSearchParams(), path: "/resource" } as never),
    ).toBe(false);
  });

  it("the Done button is inside the header", () => {
    render(<ResourceScreen />);
    const header = screen.getByRole("heading", { level: 1 }).closest("header");
    const { getByRole } = within(header as HTMLElement);
    expect(getByRole("button", { name: copy.common.done })).toBeTruthy();
  });
});
