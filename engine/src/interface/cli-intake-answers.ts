import { readFileSync } from "node:fs";
import pc from "picocolors";
import { summary } from "../core/notes.ts";
import { saveLensAnswer } from "../intake/lens-answers.ts";
import { answerOpenQuestion } from "../intake/open-questions.ts";
import { intakePrompts } from "../intake/subjects.ts";
import { type CliContext, fail, out, restText } from "./cli-shared.ts";

const pipedText = () => (process.stdin.isTTY ? "" : readFileSync(0, "utf8").trim());

function parseFacts(raw: string[] = []) {
  return raw.map((f) => {
    const [into, ...t] = f.split("::");
    return { into: into.trim(), text: t.join("::").trim() };
  });
}

function answerFlag({ held, changed }: CliContext["flags"]) {
  if (held && changed) return undefined;
  if (held) return "held";
  return changed ? "changed" : undefined;
}

const oneAnswer = (flags: CliContext["flags"]) => Boolean(flags.revisits) === Boolean(answerFlag(flags)) && !(flags.held && flags.changed);

export function save(c: CliContext): number {
  const { root, args, flags, report } = c;
  const [, lens, ...words] = args;
  const text = words.join(" ").trim() || pipedText();
  if (!lens || !text) return fail('Use: brain intake save <lens> "answer"');
  if (!oneAnswer(flags)) return fail('Use: brain intake save <lens> "answer" --revisits <line id> --held|--changed');
  const facts = parseFacts(flags.fact);
  if (facts.some((f) => !f.into || !f.text))
    return fail('Use: --fact "<note>::<fact>" for a fact about a subject.');
  const session = flags.session ? Number(flags.session) : undefined;
  const note = saveLensAnswer(root, lens, text, {
    session,
    quote: flags.quote,
    raw: flags.raw,
    question: flags.question,
    facts,
    frame: flags.frame as "work" | undefined,
    revisits: flags.revisits,
    answer: answerFlag(flags),
    hard: flags.hard,
  });
  report(summary(note), `${pc.green("Saved")} to ${note.path}`);
  return 0;
}

function printPrompts(result: ReturnType<typeof intakePrompts>) {
  if (result.ask) out(result.ask.question);
  for (const x of result.offers) out(x.prompt);
  if (result.open) out(`Still open in ${result.open.subject}, from ${result.open.date}: ${result.open.question}`);
  if (!result.ask && !result.offers.length && !result.open) out("Nothing new to ask.");
}

export function answer(c: CliContext): number {
  const [, note, ...words] = c.args;
  const { question } = c.flags;
  if (!note || !question) return fail('Use: brain intake answer <note> "answer" --question "the open question"');
  const closed = answerOpenQuestion(c.root, { note, question, answer: words.join(" ") });
  c.report(closed, `${pc.green("Done:")} ${closed.question}`);
  return 0;
}

export function ask(c: CliContext): number {
  const text = restText(c.args) || pipedText();
  if (!text) return fail('Use: brain intake ask "what the owner just said"');
  const result = intakePrompts(c.root, text, undefined, c.flags.lens);
  if (c.flags.json) c.json(result);
  else printPrompts(result);
  return 0;
}
