import type { StoredNote } from "@/lib/notes/model.ts";
import { onLock } from "@/lib/lock/vault.ts";
import { allNotes, onStoreChange } from "@/lib/storage/store.ts";
import { forgetLanded, landing, onLandingChange, type Landing } from "./landing.ts";
import { isDraftItem } from "./draft-writes.ts";
import { list, onOutboxChange, type OutboxItem } from "./outbox.ts";
import { loadPrivateWords } from "./private-words.ts";

export interface LiveState {
  notes: StoredNote[] | null;
  waiting: OutboxItem[];
  refused: OutboxItem[];
  landed: Landing[];
}

const EMPTY: LiveState = { notes: null, waiting: [], refused: [], landed: [] };

let state: LiveState = EMPTY;
let outbox: OutboxItem[] = [];
const listeners = new Set<() => void>();
const reads = { notes: 0, outbox: 0 };
let stops: (() => void)[] = [];

function arrivedIds(notes: StoredNote[] | null, sent: readonly Landing[]): Set<string> {
  if (!notes || !sent.length) return new Set();
  const ids = new Set(notes.map((n) => n.meta.client_id).filter((id) => typeof id === "string"));
  const paths = new Set(notes.map((n) => n.path));
  return new Set(
    sent.filter((l) => ids.has(l.item.id) || (l.path && paths.has(l.path))).map((l) => l.item.id),
  );
}

function compose(notes: StoredNote[] | null) {
  const queued = new Set(outbox.map((i) => i.id));
  const arrived = arrivedIds(notes, landing());
  state = {
    notes,
    waiting: outbox.filter((i) => i.refused === undefined),
    refused: outbox.filter((i) => i.refused !== undefined),
    landed: landing().filter((l) => !arrived.has(l.item.id) && !queued.has(l.item.id)),
  };
  listeners.forEach((fn) => fn());
  if (arrived.size) forgetLanded(arrived);
}

async function readNotes() {
  const ticket = ++reads.notes;
  await loadPrivateWords().catch(() => undefined);
  const notes = await allNotes().catch(() => null);
  if (ticket === reads.notes && listeners.size) compose(notes);
}

async function readOutbox() {
  const ticket = ++reads.outbox;
  const items = await list().catch(() => []);
  if (ticket !== reads.outbox || !listeners.size) return;
  outbox = items.filter((i) => !isDraftItem(i));
  compose(state.notes);
}

function start() {
  stops = [
    onStoreChange(() => void readNotes()),
    onOutboxChange(() => void readOutbox()),
    onLandingChange(() => compose(state.notes)),
    onLock(() => {
      reset();
      listeners.forEach((fn) => fn());
    }),
  ];
  void readNotes();
  void readOutbox();
}

function reset() {
  reads.notes += 1;
  reads.outbox += 1;
  outbox = [];
  state = EMPTY;
}

export function onLiveChange(fn: () => void): () => void {
  if (!listeners.size) start();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (listeners.size) return;
    stops.forEach((stop) => stop());
    stops = [];
    reset();
  };
}

export function liveState(): LiveState {
  return state;
}
