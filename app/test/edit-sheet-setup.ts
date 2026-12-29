import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { expect, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { HOME, startRouter } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { closeSheets } from "./close-sheets.ts";
import { NOW, settleSync } from "./helpers.ts";
import { reply, resetShell } from "./shell/shell-setup.tsx";
import { resizeTo, SMALL } from "./shell/split/wide-shell.tsx";

export interface Sent {
  url: string;
  body: Record<string, unknown>;
}

type Answer = (url: string, body: Record<string, unknown>) => Response | undefined;

export function serve(notes: StoredNote[], answer: Answer = () => undefined): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (!init?.body) return reply(200, { now: `${NOW}T09:00:00.000Z`, notes });
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    sent.push({ url, body });
    return answer(url, body) ?? reply(200, { undo_id: "4f1c9a2e" });
  });
  return sent;
}

function goOffline() {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
}

export async function startEditTest(notes: StoredNote[]) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  resizeTo(SMALL);
  history.replaceState(null, "", HOME);
  startRouter();
  clearToasts();
  resetSyncState();
  registerWrites();
  goOffline();
  await clearStore();
  await putNotes(notes);
  await syncNow();
}

async function dropSheet() {
  act(() => screen.queryByRole("button", { name: copy.common.close })?.click());
  await waitFor(() => {
    act(() => screen.queryByRole("button", { name: copy.goals.fields.leave })?.click());
    expect(document.querySelector("body > div")).toBeNull();
  });
}

export async function endEditTest() {
  goOffline();
  cleanup();
  await dropSheet();
  await settleSync();
  await closeSheets();
  clearToasts();
  resetShell();
  resizeTo(64);
}

export function titleBox() {
  return screen.findByRole("textbox", { name: copy.notes.editTitle });
}

export async function openedSheet(open: () => Promise<void>) {
  const done = open();
  const box = await titleBox();
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
  await act(() => new Promise((ready) => setTimeout(ready)));
  return { done, box, user: userEvent.setup({ delay: null }) };
}

export async function pickRow(user: UserEvent, property: RegExp, choice: string | RegExp) {
  await user.click(screen.getByRole("button", { name: property }));
  await user.click(await screen.findByRole("button", { name: choice }));
}

export function tapSave(user: UserEvent) {
  return user.click(screen.getByRole("button", { name: copy.common.save }));
}

export function tapX(user: UserEvent) {
  return user.click(screen.getByRole("button", { name: copy.common.close }));
}

function tapOutside(user: UserEvent) {
  return user.click(document.querySelector('[data-state="open"]:not([role])')!);
}

async function pressEscape() {
  fireEvent.keyDown(document.body, { key: "Escape" });
}

async function pressBack() {
  await act(async () => {
    const popped = new Promise((done) => addEventListener("popstate", done, { once: true }));
    history.back();
    await popped;
  });
}

async function swipeDown() {
  const head = screen.getByRole("dialog").firstElementChild as HTMLElement;
  head.setPointerCapture = () => undefined;
  fireEvent.pointerDown(head, { pointerId: 1, button: 0, clientY: 100 });
  fireEvent.pointerMove(head, { pointerId: 1, clientY: 700 });
  fireEvent.pointerUp(head, { pointerId: 1, clientY: 700 });
}

export const WAYS_OUT = [
  { way: "a tap outside", leave: tapOutside },
  { way: "a swipe down", leave: swipeDown },
  { way: "Escape", leave: pressEscape },
  { way: "the back button", leave: pressBack },
];

export function toasts() {
  return toastSnapshot().map((toast) => toast.message);
}

export function tapUndo() {
  toastSnapshot()
    .at(-1)
    ?.actions.find((action) => action.label === copy.common.undo)
    ?.onClick();
}

export async function waiting() {
  return (await list()).map(({ kind, payload }) => ({ kind, payload }));
}
