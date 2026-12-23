export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type ToastTone = "offline" | "error" | "deleted";

export interface ToastItem {
  id: number;
  message: string;
  detail?: string;
  actions: ToastAction[];
  tone?: ToastTone;
  areas?: string[];
  href?: string;
  leaving: boolean;
}

export interface ToastOptions {
  ms?: number;
  detail?: string;
  action?: ToastAction;
  actions?: ToastAction[];
  tone?: ToastTone;
  areas?: string[];
  href?: string;
}

interface Expiry {
  left: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

const LEAVE_MS = 200;
let items: ToastItem[] = [];
let pileOpen = false;
let nextId = 1;
const listeners = new Set<() => void>();
const leaveTimers = new Set<ReturnType<typeof setTimeout>>();
const expiries = new Map<number, Expiry>();

function stacked(): boolean {
  return items.filter((t) => !t.leaving).length > 1;
}

function holding(): boolean {
  return pileOpen && stacked();
}

function startExpiry(id: number, expiry: Expiry) {
  expiry.startedAt = Date.now();
  expiry.timer = setTimeout(() => {
    expiries.delete(id);
    closeToast(id);
  }, expiry.left);
}

function pauseExpiry(expiry: Expiry) {
  if (expiry.timer === undefined) return;
  clearTimeout(expiry.timer);
  expiry.timer = undefined;
  expiry.left = Math.max(0, expiry.left - (Date.now() - expiry.startedAt));
}

function syncExpiries() {
  const hold = holding();
  expiries.forEach((expiry, id) => {
    if (hold) pauseExpiry(expiry);
    else if (expiry.timer === undefined) startExpiry(id, expiry);
  });
}

function publish(next: ToastItem[]) {
  items = next;
  if (!stacked()) pileOpen = false;
  syncExpiries();
  listeners.forEach((fn) => fn());
}

function later(fn: () => void, ms: number) {
  const timer = setTimeout(() => {
    leaveTimers.delete(timer);
    fn();
  }, ms);
  leaveTimers.add(timer);
}

export function closeToast(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  const expiry = expiries.get(id);
  if (expiry) {
    pauseExpiry(expiry);
    expiries.delete(id);
  }
  publish(items.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  later(() => publish(items.filter((t) => t.id !== id)), LEAVE_MS);
}

export function toast(message: string, opts: number | ToastOptions = {}) {
  const o = typeof opts === "number" ? { ms: opts } : opts;
  const id = nextId++;
  const actions = [...(o.actions ?? []), ...(o.action ? [o.action] : [])];
  expiries.set(id, { left: o.ms ?? (actions.length ? 5000 : 3000), startedAt: 0 });
  publish([
    ...items,
    {
      id,
      message,
      detail: o.detail,
      actions,
      tone: o.tone,
      areas: o.areas,
      href: o.href,
      leaving: false,
    },
  ]);
}

export function setPileOpen(open: boolean) {
  pileOpen = open;
  syncExpiries();
  listeners.forEach((fn) => fn());
}

export function clearToasts() {
  leaveTimers.forEach(clearTimeout);
  leaveTimers.clear();
  expiries.forEach(pauseExpiry);
  expiries.clear();
  pileOpen = false;
  publish([]);
}

export function subscribeToasts(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function toastSnapshot(): ToastItem[] {
  return items;
}

export function pileOpenSnapshot(): boolean {
  return holding();
}
