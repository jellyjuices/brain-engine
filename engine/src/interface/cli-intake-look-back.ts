import pc from "picocolors";
import { markHardLine, skipLookBack } from "../intake/look-back.ts";
import { type OldLine, relatedLines } from "../intake/related.ts";
import { type LookBackThread, type YearlyLookBack, yearlyLookBack } from "../intake/yearly.ts";
import { type CliContext, fail, restText } from "./cli-shared.ts";

const RELATED_LIMIT = 20;

const lineText = (l: OldLine) => `${pc.bold(l.text)}\n  ${pc.dim([l.date, l.lens, l.settled && "settled", l.id].filter(Boolean).join(" · "))}`;

export function related(c: CliContext): number {
  const { root, args, flags } = c;
  const answer = restText(args);
  if (!answer || !flags.lens) return fail('Use: brain intake related "new answer" --lens <lens>');
  const found = relatedLines(root, flags.lens, answer, { asked: flags.asked, hard: flags.hard, limit: c.limit ?? RELATED_LIMIT });
  const text = found.lines.length ? found.lines.map(lineText) : ["No old lines to look at."];
  c.report(found, [...text, ...(found.more ? [`and ${found.more} more`] : []), ...(found.lookBack.why ? [`${found.lookBack.why} Save it as a thread.`] : [])].join("\n"));
  return 0;
}

const MARKS: Record<string, { mark: typeof skipLookBack; said: string }> = {
  skip: { mark: skipLookBack, said: "Skipped" },
  hard: { mark: markHardLine, said: "Marked as hard" },
};

const threadText = (t: LookBackThread) => `${pc.bold(t.question)}\n  ${pc.dim(t.line ? `${t.line.date} · ${t.line.text} · ${t.line.id}` : t.lens)}`;

function yearlyText({ threads, lenses, more }: YearlyLookBack): string {
  const parts = [
    ...(threads.length ? [`Look-back threads\n\n${threads.map(threadText).join("\n")}`] : []),
    ...lenses.map((l) => `${l.title}\n\n${l.lines.map(lineText).join("\n")}`),
    ...(more ? [`and ${more} more`] : []),
  ];
  return parts.join("\n\n") || "Nothing to look back at yet.";
}

function listYearly(c: CliContext): number {
  const found = yearlyLookBack(c.root, { lens: c.flags.lens, limit: c.limit });
  c.report(found, yearlyText(found));
  return 0;
}

export function lookBack(c: CliContext): number {
  const [, action, id] = c.args;
  if (!action) return listYearly(c);
  const chosen = MARKS[action];
  if (!chosen || !id) return fail("Use: brain intake look-back, or brain intake look-back skip|hard <line id>");
  const line = chosen.mark(c.root, id);
  c.report({ id: line.id }, `${pc.green(chosen.said)}: ${line.text}`);
  return 0;
}
