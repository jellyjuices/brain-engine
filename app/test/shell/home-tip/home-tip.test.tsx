import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { finishLink } from "@/lib/flows/link/link-flow.ts";
import { setLinkStep } from "@/lib/lock/link-state.ts";
import { resetVault } from "@/lib/lock/vault.ts";
import { HomeTip } from "@/shell/home-tip/home-tip.tsx";
import { fastPasswordKeys } from "../../helpers.ts";
import { DEVICE_ID, FakeWorker, PASSWORD } from "../../screens/link/fake-worker.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";
const LAPTOP = "Mozilla/5.0 (X11; Linux x86_64)";
const title = copy.pairing.saveTitle("Ottilie");

function onDevice(userAgent: string, standalone = false) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query === "(display-mode: standalone)"
      ? ({ matches: standalone } as MediaQueryList)
      : real(query),
  );
}
async function linkThenOpen() {
  setLinkStep({ at: "name", id: DEVICE_ID });
  await finishLink("Pocket", PASSWORD);
  render(<HomeTip />);
}

beforeEach(async () => {
  fastPasswordKeys();
  localStorage.clear();
  sessionStorage.clear();
  await resetVault();
  const worker = new FakeWorker();
  worker.linked = true;
  vi.stubGlobal("fetch", worker.fetch);
});
afterEach(() => {
  setLinkStep(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("a phone browser shows the tip with the name of the brain after the first link", async () => {
  onDevice(IPHONE);
  await linkThenOpen();
  expect(await screen.findByRole("complementary", { name: title })).toBeVisible();
});

it.each([
  { where: "the Home Screen app", userAgent: IPHONE, standalone: true },
  { where: "a laptop", userAgent: LAPTOP, standalone: false },
])("$where shows no tip", async ({ userAgent, standalone }) => {
  onDevice(userAgent, standalone);
  await linkThenOpen();
  expect(screen.queryByRole("complementary")).toBeNull();
});

it("a second open shows no tip, also after a new link", async () => {
  onDevice(IPHONE);
  await linkThenOpen();
  cleanup();
  await linkThenOpen();
  expect(screen.queryByRole("complementary")).toBeNull();
});
