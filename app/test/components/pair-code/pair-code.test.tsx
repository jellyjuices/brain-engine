import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import decodeQR from "qr/decode.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PairCode } from "@/components/pair-code/pair-code.tsx";
import { copy } from "@/content/index.ts";

const FIRST = "7KQM4TXB";
const SECOND = "R2HW9CNE";
const LIFE = 600;
const SCALE = 4;

function reply(code: string, expires_in = LIFE) {
  return Response.json({ code, expires_at: 1, expires_in });
}

function serve(...answers: Response[]) {
  const fetchSpy = vi.fn<typeof fetch>();
  answers.forEach((answer) => fetchSpy.mockResolvedValueOnce(answer));
  vi.stubGlobal("fetch", fetchSpy);
  return fetchSpy;
}

function pass(ms: number) {
  return act(() => vi.advanceTimersByTimeAsync(ms));
}

async function open() {
  const view = render(<PairCode />);
  await pass(0);
  return view;
}

async function setHidden(hidden: boolean) {
  vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
  await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
}

async function setOnline(online: boolean) {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(online);
  await act(async () => void window.dispatchEvent(new Event(online ? "online" : "offline")));
}

function typed(code: string) {
  return screen.queryByText(copy.devices.letters([...code].join(" ")));
}

function scanQr(): string {
  const qr = screen.getByRole("img", { name: copy.devices.qr });
  const side = Number(qr.getAttribute("viewBox")?.split(" ")[2]) * SCALE;
  const ink = new Set(
    [...(qr.querySelector("path")?.getAttribute("d") ?? "").matchAll(/M(\d+) (\d+)/g)].map(
      ([, x, y]) => `${x} ${y}`,
    ),
  );
  const data = Uint8Array.from({ length: side * side * 4 }, (_, i) => {
    const pixel = Math.floor(i / 4);
    const cell = `${Math.floor((pixel % side) / SCALE)} ${Math.floor(pixel / side / SCALE)}`;
    return i % 4 !== 3 && ink.has(cell) ? 0 : 255;
  });
  return decodeQR({ width: side, height: side, data });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-05T09:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PairCode", () => {
  it("shows a QR that scans to the pair address of this app, and the code", async () => {
    serve(reply(FIRST));

    await open();

    expect(scanQr()).toBe(`${window.location.origin}/pair#${FIRST}`);
    expect(typed(FIRST)).toBeInTheDocument();
  });

  it("makes a new code when the time is up", async () => {
    serve(reply(FIRST), reply(SECOND));
    await open();

    await pass(LIFE * 1000);

    expect(typed(FIRST)).toBeNull();
    expect(typed(SECOND)).toBeInTheDocument();
    expect(scanQr()).toBe(`${window.location.origin}/pair#${SECOND}`);
  });

  it("shows no code after a renewal fails, and gets one on Try again", async () => {
    serve(reply(FIRST), Response.json({}, { status: 500 }), reply(SECOND));
    vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await open();
    await pass(LIFE * 1000);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: copy.devices.qr })).toBeNull();

    await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));
    await pass(0);

    expect(typed(SECOND)).toBeInTheDocument();
  });

  it("never shows the old code on a page that was hidden past the end", async () => {
    const fetchSpy = serve(reply(FIRST));
    fetchSpy.mockReturnValue(new Promise(() => {}));
    await open();
    await setHidden(true);
    expect(typed(FIRST)).toBeNull();
    vi.setSystemTime(Date.now() + LIFE * 1000);

    await setHidden(false);

    expect(typed(FIRST)).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("shows no code offline, and a new one when the signal is back", async () => {
    serve(reply(FIRST), reply(SECOND));
    await open();
    await setOnline(false);
    expect(screen.getByText(copy.devices.offlineBody)).toBeInTheDocument();
    expect(typed(FIRST)).toBeNull();

    await setOnline(true);
    await pass(0);

    expect(typed(SECOND)).toBeInTheDocument();
  });

  it("asks one time and shows the error page when the code has no life", async () => {
    const fetchSpy = serve(reply(FIRST, 0));

    await open();
    await pass(LIFE * 1000);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("leaves no timer when the answer comes after it closed", async () => {
    const late: { resolve?: (res: Response) => void } = {};
    serve().mockReturnValue(new Promise((resolve) => Object.assign(late, { resolve })));
    const view = await open();
    view.unmount();

    late.resolve?.(reply(FIRST));
    await pass(0);

    expect(vi.getTimerCount()).toBe(0);
  });
});
