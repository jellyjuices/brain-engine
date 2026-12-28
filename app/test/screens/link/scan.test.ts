import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { encodeQR } from "qr";
import { afterEach, beforeAll, beforeEach, expect, it, vi, type MockInstance } from "vitest";
import { copy } from "@/content/index.ts";
import { fastPasswordKeys } from "../../helpers.ts";
import { FakeCamera } from "./fake-camera.ts";
import { FakeWorker, GOOD_CODE } from "./fake-worker.ts";

const words = copy.pairing;
const user = userEvent.setup({ delay: null });
let worker: FakeWorker;
let camera: FakeCamera;
let heard: MockInstance<typeof window.addEventListener>;

function qrOf(address: string) {
  return encodeQR(address, "raw", { border: 4, scale: 8 });
}
function ownQr() {
  return qrOf(`${location.origin}/pair#${GOOD_CODE}`);
}
function show(visibility: DocumentVisibilityState) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visibility);
  document.dispatchEvent(new Event("visibilitychange"));
}
async function openScan() {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState(null, "", "/");
  vi.resetModules();
  await import("@/main.ts");
  await user.click(await screen.findByRole("button", { name: words.scan }));
}

beforeAll(async () => {
  vi.stubEnv("SHOW_LOCK", "true");
  await import("qr/decode.js");
  await import("@/screens/link/link-screen.tsx");
  await import("@/screens/lock/mount-lock.tsx");
}, 30_000);

beforeEach(async () => {
  fastPasswordKeys();
  heard = vi.spyOn(window, "addEventListener");
  sessionStorage.clear();
  localStorage.clear();
  await (await import("@/lib/lock/vault.ts")).resetVault();
  worker = new FakeWorker();
  camera = new FakeCamera();
  vi.stubGlobal("fetch", worker.fetch);
});
afterEach(() => {
  heard.mock.calls.forEach(([type, listener]) => window.removeEventListener(type, listener));
  camera.restore();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("a QR of this app links the device and stops the camera", async () => {
  camera.sees(ownQr());
  await openScan();
  expect(await screen.findByRole("main", { name: words.nameTitle })).toBeVisible();
  expect(camera.isOn()).toBe(false);
});

it("a QR of another address is not used, and the camera reads on", async () => {
  camera.sees(qrOf(`https://elsewhere.example/pair#${GOOD_CODE}`));
  await openScan();
  await waitFor(() => expect(camera.looks).toBeGreaterThan(1));
  expect(worker.calls).not.toContain("POST /api/pair");
  expect(camera.isOn()).toBe(true);
});

it.each([
  { refusal: "NotAllowedError", title: words.cameraOff },
  { refusal: "NotFoundError", title: words.noCamera },
])("a camera that fails with $refusal offers the typed code", async ({ refusal, title }) => {
  camera.refusal = refusal;
  await openScan();
  expect(await screen.findByText(title)).toBeVisible();
  await user.click(screen.getByRole("button", { name: words.codeTitle }));
  expect(await screen.findByRole("textbox", { name: words.codeLabel })).toBeVisible();
});

it("Cancel stops the camera", async () => {
  await openScan();
  await waitFor(() => expect(camera.isOn()).toBe(true));
  await user.click(screen.getByRole("button", { name: copy.common.cancel }));
  expect(camera.isOn()).toBe(false);
});

it("the app in the background stops the camera, and it starts again on return", async () => {
  await openScan();
  await waitFor(() => expect(camera.isOn()).toBe(true));
  show("hidden");
  expect(camera.isOn()).toBe(false);
  show("visible");
  await waitFor(() => expect(camera.isOn()).toBe(true));
});
