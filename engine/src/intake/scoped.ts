import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Note } from "../core/notes.ts";
import { loadAll, readNote } from "../core/files.ts";
import { lensPrivacy, markStageDone, readSettings, stagesDone, tracksDone, type Track, writeTracksDone } from "./lenses.ts";
import { findStage, type Stage } from "./stages.ts";

export interface ScopedLine {
  line: string;
  ok: boolean | null;
}

export function workScoped(root: string, notes: Note[] = loadAll(root)): ScopedLine[] {
  const lines: ScopedLine[] = [];

  // Line 1: Every active project has an open to-do or waits on someone
  const projectNotes = notes.filter((n) => n.meta.type === "Project" && (n.meta.status === "active" || n.meta.status === undefined));
  let line1Ok = true;
  for (const p of projectNotes) {
    const hasTodo = p.body.includes("- [ ] ");
    const isWaiting = p.meta.waiting !== undefined || p.body.includes("waiting");
    if (!hasTodo && !isWaiting) {
      line1Ok = false;
    }
  }
  lines.push({ line: "Every active project has an open to-do or waits on someone", ok: line1Ok });

  // Line 2: Each work area had its questions
  lines.push({ line: "Each work area had its questions", ok: null });

  // Line 3: No work dump line is left in the Inbox
  const captureNotes = notes.filter((n) => n.meta.type === "Capture" && Array.isArray(n.meta.tags) && n.meta.tags.includes("intake"));
  const inInbox = captureNotes.filter((n) => n.path.split("/")[0] === "inbox" && !n.meta.outcome);
  lines.push({ line: "No work dump line is left in the Inbox", ok: inInbox.length === 0 });

  // Line 4: Values holds three work lines
  const valuesPath = "me/values.md";
  let valuesCount = 0;
  if (existsSync(join(root, valuesPath))) {
    const valuesBody = readFileSync(join(root, valuesPath), "utf8");
    for (const vLine of valuesBody.split("\n")) {
      if (vLine.includes(" · work")) {
        valuesCount++;
      }
    }
  }
  lines.push({ line: "Values holds three work lines", ok: valuesCount >= 3 });

  // Line 5: One real work day is on record
  const dayPath = "me/day.md";
  let dayCount = 0;
  if (existsSync(join(root, dayPath))) {
    const dayBody = readFileSync(join(root, dayPath), "utf8");
    for (const dLine of dayBody.split("\n")) {
      if (dLine.includes(" · work")) {
        dayCount++;
      }
    }
  }
  lines.push({ line: "One real work day is on record", ok: dayCount >= 1 });

  // Line 6: One work fear and one wish, or a skip
  const futurePath = "me/future.md";
  const settings = readSettings(root);
  const done = stagesDone(settings);
  let futureCount = 0;
  if (existsSync(join(root, futurePath))) {
    const futureBody = readFileSync(join(root, futurePath), "utf8");
    for (const fLine of futureBody.split("\n")) {
      if (fLine.includes(" · work")) {
        futureCount++;
      }
    }
  }
  const hasFearSkip = done["work-fear"] !== undefined;
  lines.push({ line: "One work fear and one wish, or a skip", ok: futureCount >= 1 || hasFearSkip });

  // Line 7: The owner says this covers their work for now
  lines.push({ line: "The owner says this covers their work for now", ok: null });

  return lines;
}

export function selfScoped(root: string): boolean {
  const settings = readSettings(root);
  const done = stagesDone(settings);
  for (let i = 1; i <= 7; i++) {
    const stage = findStage(String(i));
    if (stage && done[stage.key]) continue;
    if (stage) {
      for (const lens of stage.lenses) {
        const privacy = lensPrivacy(root, lens);
        if (privacy !== "skip") {
          return false;
        }
      }
    }
  }
  return true;
}

export function markStage(root: string, q: string): Stage {
  const stage = findStage(q);
  if (!stage) throw new Error(`unknown stage ${q}. Use a number 0 to 12, W1 to W11, a stage name or a lens.`);

  if (stage.key === "work-scoped") {
    const lines = workScoped(root);
    const falseLines = lines.filter((l) => l.ok === false);
    if (falseLines.length > 0) {
      const msg = "Work is not scoped yet. Missing:\n" + falseLines.map((l) => `- ${l.line}`).join("\n");
      throw new Error(msg);
    }
  }

  const result = markStageDone(root, q);

  if (stage.key === "work-scoped") {
    writeTracksDone(root, "work");
  } else if (stage.track === "self" || stage.track === "both") {
    if (selfScoped(root)) {
      const meta = readSettings(root);
      if (!tracksDone(meta).self) {
        writeTracksDone(root, "self");
      }
    }
  }

  return result;
}
