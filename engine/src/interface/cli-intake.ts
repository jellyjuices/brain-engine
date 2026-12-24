import { readFileSync } from "node:fs";
import pc from "picocolors";
import { brainDump } from "../capture/actions.ts";
import { summary } from "../core/notes.ts";
import { setLensPrivacy, setTrack } from "../intake/lenses.ts";
import { markStage as markStageScoped, workScoped } from "../intake/scoped.ts";
import { lookBackAllowed, relatedLines } from "../intake/look-back-related.ts";
import { lookBackList } from "../intake/look-back-yearly.ts";
import { redact } from "../intake/redact.ts";
import { intakeStatus, intakeStatusMarkdown } from "../intake/intake-status.ts";
import { type OpenQuestion, sessionQuestions } from "../intake/open-questions.ts";
import { addSubjectFact, setRole } from "../intake/subjects.ts";
import { saveSubject, type SubjectResult } from "../intake/subject-save.ts";
import { fileIntakeTodo } from "../intake/intake-todo.ts";
import { endSummary } from "../intake/intake-end.ts";
import { stageText, validStages } from "../intake/intake-resume.ts";
import { ask, save } from "./cli-intake-answers.ts";
import { type CliContext, fail, out, plural, restText } from "./cli-shared.ts";

type Handler = (c: CliContext) => number;

function subject(c: CliContext): number {
  const { root, args, flags, report } = c;
  const name = restText(args);
  if (!name)
    return fail(
      'Use: brain intake subject "Name" --type person --role "…" --about <note> --fact "first fact"',
    );
  const result = saveSubject(root, {
    name,
    type: flags.type,
    role: flags.role,
    about: flags.about,
    fact: flags.fact?.[0],
    description: flags.description,
  });
  report(result, subjectReply(name, result));
  return 0;
}

function subjectReply(name: string, result: SubjectResult): string {
  if (result.never) return `${name} is not a subject. The brain does not ask about it again.`;
  return result.skipped ? `Skipped ${name}. Nothing written.` : `${pc.green("Added")} ${result.path}`;
}

function fact(c: CliContext): number {
  const [, into, ...words] = c.args;
  const text = words.join(" ").trim();
  if (!into || !text) return fail('Use: brain intake fact <note> "fact"');
  const path = addSubjectFact(c.root, into, text);
  c.report({ path }, `${pc.green("Added")} to ${path}`);
  return 0;
}

function role(c: CliContext): number {
  const { root, args, flags, report } = c;
  if (!args[1] || !flags.about)
    return fail('Use: brain intake role <subject> --about <note> --role "…"');
  const path = setRole(root, args[1], flags.about, flags.role ?? "");
  report({ path }, `${pc.green("Fixed")} ${path}`);
  return 0;
}

function todo(c: CliContext): number {
  const text = restText(c.args);
  if (!text) return fail('Use: brain intake todo "text" --when tomorrow --about <note>');
  const result = fileIntakeTodo(c.root, text, { when: c.flags.when, about: c.flags.about });
  c.report(
    result,
    `${pc.green("Added")} to ${result.into} as ${result.as === "note" ? "a note" : "a to-do"}.`,
  );
  return 0;
}

function end(c: CliContext): number {
  const result = endSummary(c.root);
  c.report(result, result.text.join("\n"));
  return 0;
}

function redactWords(c: CliContext): number {
  const words = restText(c.args);
  if (!words) return fail('Use: brain intake redact "words to remove"');
  const r = redact(c.root, words);
  c.report(
    r,
    `${pc.green("Redacted")} ${plural(r.lensLines, "lens line")}, ${plural(r.rawAnswers, "raw answer")}, ${plural(r.threads, "thread")}.`,
  );
  return 0;
}

function privacy(c: CliContext): number {
  const [, lens, level] = c.args;
  if (!lens || !level) return fail("Use: brain intake privacy <lens> full|headline|skip");
  const note = setLensPrivacy(c.root, lens, level);
  c.report(summary(note), `${pc.green("Set")} ${lens} to ${level}`);
  return 0;
}

function askOwnerLines(root: string, key: string) {
  if (key !== "work-scoped") return;
  for (const l of workScoped(root).filter((x) => x.ok === null)) out(`Ask the owner: ${l.line}`);
}

function notScoped(e: unknown): number {
  const message = (e as Error).message;
  if (!message.startsWith("Work is not scoped yet")) throw e;
  out(message);
  return 1;
}

function done(c: CliContext): number {
  if (!c.args[1]) return fail("Use: brain intake done <stage>");
  try {
    const st = markStageScoped(c.root, c.args.slice(1).join(" "));
    c.report(st, `${pc.green("Done:")} stage ${st.n}, ${st.name}`);
    askOwnerLines(c.root, st.key);
    return 0;
  } catch (e) {
    return notScoped(e);
  }
}

function track(c: CliContext): number {
  if (!c.args[1]) return fail("Use: brain intake track work|self");
  try {
    const t = setTrack(c.root, c.args[1]);
    c.report({ track: t }, `${pc.green("Track:")} ${t}`);
    return 0;
  } catch (e) {
    return fail((e as Error).message);
  }
}

function questionRows(questions: OpenQuestion[]): string {
  if (!questions.length) return "";
  const rows = questions.map((q) => `- ${q.id} · ${q.subject} · ${q.date} · ${q.text}`);
  return `\n\n**Open questions to ask back:**\n${rows.join("\n")}`;
}

function status(c: CliContext): number {
  const st = intakeStatus(c.root);
  const openQuestions = sessionQuestions(c.root);
  c.report({ ...st, openQuestions }, intakeStatusMarkdown(st) + questionRows(openQuestions));
  return 0;
}

function stage(c: CliContext): number {
  const n = Number(c.args[1]);
  if (!c.args[1] || !Number.isInteger(n)) return fail(validStages());
  try {
    out(stageText(c.root, n));
    return 0;
  } catch (e) {
    return fail((e as Error).message);
  }
}

function related(c: CliContext): number {
  const answer = restText(c.args);
  if (!answer || !c.flags.lens) return fail('Use: brain intake related "answer" --lens <lens>');
  const result = {
    allowed: lookBackAllowed(c.root),
    lines: relatedLines(c.root, c.flags.lens, answer),
  };
  c.report(result, `${plural(result.lines.length, "old line")}${result.allowed ? "" : " (no look back this session)"}.`);
  return 0;
}

function lookBack(c: CliContext): number {
  const result = lookBackList(c.root);
  c.report(result, `${plural(result.threads.length, "look-back thread")}, ${plural(result.lines.length, "old line")}.`);
  return 0;
}

function dump(c: CliContext): number {
  if (c.args[0] || process.stdin.isTTY)
    return fail(
      "Use: brain intake <status|stage|save|ask|related|look-back|subject|fact|role|todo|end|redact|privacy|done|track>, or pipe text in: one line is one note.",
    );
  const notes = brainDump(c.root, readFileSync(0, "utf8"), {
    single: c.flags.single,
    area: c.flags.area,
  });
  c.report(notes.map(summary), `${pc.green("Saved")} ${plural(notes.length, "note")} to inbox/.`);
  return 0;
}

const INTAKE: Record<string, Handler> = {
  status,
  stage,
  save,
  ask,
  related,
  "look-back": lookBack,
  subject,
  fact,
  role,
  todo,
  end,
  redact: redactWords,
  privacy,
  done,
  track,
};

export async function intakeCommand(c: CliContext): Promise<number> {
  return (INTAKE[c.args[0] ?? ""] ?? dump)(c);
}
