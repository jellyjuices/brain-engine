import { readFileSync } from "node:fs";
import { replyText, saveAnswer } from "../intake/answer.ts";
import { QUESTION_PREFIX } from "../intake/open-questions.ts";
import { intakePrompts } from "../intake/subjects.ts";
import { type CliContext, fail, out, restText } from "./cli-shared.ts";

const pipedText = () => (process.stdin.isTTY ? "" : readFileSync(0, "utf8").trim());

function parseFacts(raw: string[] = []) {
  return raw.map((f) => {
    const [into, ...t] = f.split("::");
    return { into: into.trim(), text: t.join("::").trim() };
  });
}

export function save(c: CliContext): number {
  const { root, args, flags, report } = c;
  const [, lens, ...words] = args;
  const text = words.join(" ").trim() || pipedText();
  if (!lens || !text) return fail('Use: brain intake save <lens> "answer"');
  const facts = parseFacts(flags.fact);
  if (facts.some((f) => !f.into || !f.text))
    return fail('Use: --fact "<note>::<fact>" for a fact about a subject.');
  const { held, changed } = flags;
  const closes = flags.revisits?.startsWith(QUESTION_PREFIX) ? flags.revisits : undefined;
  const revisits = closes ? undefined : flags.revisits;
  if (closes && (held || changed))
    return fail("Use: --revisits <question id> with no --held or --changed.");
  if (revisits !== undefined && Boolean(held) === Boolean(changed))
    return fail("Use: --revisits <line id> with --held or --changed.");
  const reply = saveAnswer(root, lens, text, {
    closes,
    revisits,
    held: revisits === undefined ? undefined : Boolean(held),
    session: flags.session ? Number(flags.session) : undefined,
    quote: flags.quote,
    raw: flags.raw,
    question: flags.question,
    thread: flags.thread,
    facts,
    frame: flags.frame as "work" | undefined,
  });
  report(reply, replyText(reply));
  return 0;
}

function printPrompts(result: ReturnType<typeof intakePrompts>) {
  if (result.ask) out(result.ask.question);
  for (const x of result.offers) out(x.prompt);
  if (!result.ask && !result.offers.length) out("Nothing new to ask.");
}

export function ask(c: CliContext): number {
  const text = restText(c.args) || pipedText();
  if (!text) return fail('Use: brain intake ask "what the owner just said"');
  const result = intakePrompts(c.root, text);
  if (c.flags.json) c.json(result);
  else printPrompts(result);
  return 0;
}
