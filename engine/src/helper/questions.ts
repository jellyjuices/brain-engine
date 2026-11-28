import { appendToSection, SEP } from "../../shared/line/index.ts";
import { readNote } from "../core/files.ts";
import { lensPrivacy, LENSES } from "../intake/lenses.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { askOff } from "./group-file.ts";
import { quoted } from "./guard.ts";
import { byToken, oneLine } from "./mark.ts";
import type { Plan } from "./plan.ts";
import { MAX_QUESTIONS, questionLenses, type QuestionsReply, questionsSchema, questionsSystem, questionsUser } from "./questions-ask.ts";
import { ask } from "./runner.ts";
import { isPrivate } from "./subjects.ts";

const INTAKE_HEADING = "# Intake";

export async function runQuestions(root: string, job: Job, signal: AbortSignal): Promise<Plan> {
  if (isPrivate(job.note)) throw new Error("Questions do not read private notes.");
  const file = readNote(root, job.note);
  const open = LENSES.filter((l) => questionLenses().includes(l.slug) && lensPrivacy(root, l.slug) !== "skip");
  const schema = questionsSchema(open.map((l) => l.slug));
  const reply = (await ask({ kind: "questions", system: questionsSystem(schema), user: questionsUser(file.body, open), schema, maxTokens: 1500, temperature: 0.5, signal })) as QuestionsReply;
  const have = new Set(file.body.split("\n").map((l) => l.split(SEP)[0].replace(/^- /, "")));
  const lines = new Map<string, string>();
  let no_quote = 0;
  for (const q of reply.questions.slice(0, MAX_QUESTIONS)) {
    const text = oneLine(q.question);
    if (!quoted(file.body, q.from)) no_quote++;
    else if (text && !have.has(text)) lines.set(text, `- ${text}${SEP}lens ${q.lens}${SEP}${byToken(job.by ?? "helper")}`);
  }
  const body = [...lines.values()].reduce((b, line) => appendToSection(b, INTAKE_HEADING, line), file.body);
  const done = askOff(file, "intake", body);
  return { msg: `questions ${job.id}: ${lines.size} questions for ${job.note}`, files: done ? [done] : [], counts: { questions: lines.size, no_quote } };
}
