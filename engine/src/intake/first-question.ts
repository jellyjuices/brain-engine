import { brainDump } from "../capture/actions.ts";
import { changeFiles, log } from "../core/log.ts";
import { LENSES, lensPath } from "./lenses.ts";
import { markStage } from "./scoped.ts";
import { SETTINGS_PATH } from "./settings.ts";
import { needStage, type Stage } from "./stages.ts";
import { addThread, isKept, updateThread } from "./threads.ts";

const NO_FIRST_QUESTION = ["setup", "synthesis", "work-scoped"];

export function firstQuestionStage(q: string, lens?: string): Stage {
  const stage = needStage(q);
  if (NO_FIRST_QUESTION.includes(stage.key)) throw new Error(`The stage ${stage.name} has no first question.`);
  if (lens && lens !== stage.lenses[0]) throw new Error(`The stage ${stage.name} does not save to the lens ${lens}.`);
  return stage;
}

export function saveDump(root: string, stage: Stage, answer: string, logMark = ""): string[] {
  markStage(root, stage.key);
  const paths = brainDump(root, answer).map((note) => note.path);
  log(root, `intake: ${stage.name}, ${paths.length} added to inbox/ ${logMark}`.trim());
  return paths;
}

export function skipQuestion(root: string, question: string, stage?: Stage): void {
  const isDump = stage?.lenses.length === 0;
  const paths = isDump ? [SETTINGS_PATH] : LENSES.map((l) => lensPath(l.slug));
  changeFiles(root, paths, `intake: later: ${question}`, () => {
    if (isDump) markStage(root, stage.key);
    else if (stage && !isKept(root, question)) addThread(root, { question, lens: stage.lenses[0], status: "parked" });
    else updateThread(root, question, { status: "parked" });
  });
}
