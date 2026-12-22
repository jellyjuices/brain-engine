import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel, TODAY } from "./goals-dates.ts";
import { hitLine, isCount, markText, needsNext, readLine } from "./goals-lines.ts";
import type { Goal, Line, MovingLine, PeriodLine } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";

export type LineStep = "ask" | "number" | "lookBack" | "day" | "kept" | "next";

function firstStep(line: Line): LineStep {
  if (needsNext(line)) return "next";
  return line.kind === "period" && !line.until ? "day" : "ask";
}

export function useLineSteps(goal: Goal, asked: Line) {
  const { saveLine, closeSheet } = useGoalsMock();
  const [line, setLine] = useState(asked);
  const [step, setStep] = useState(() => firstStep(asked));
  const [kept, setKept] = useState("");

  function finish(next: Line, message: string, detail: string) {
    saveLine(goal.id, next.id, next);
    closeSheet();
    toast(message, { detail });
  }

  function keep(text: string) {
    setKept(text);
    setStep("kept");
  }

  return {
    line,
    step,
    kept,
    setStep,
    hit: () => {
      const after = hitLine(line);
      const text = markText(line);
      saveLine(goal.id, line.id, after, { date: TODAY, kind: "hit", text });
      setLine(after ?? line);
      keep(text);
    },
    lookBack: (words: string) => {
      const entry = { date: TODAY, kind: "look back" as const, text: line.name, words };
      saveLine(goal.id, line.id, undefined, entry);
      keep(line.name);
    },
    setNext: (next: Line) =>
      finish(next, S.added, (isCount(next) && readLine(next).now) || markText(next)),
    setDay: (period: PeriodLine, until: string) =>
      finish(
        { ...period, from: kept ? TODAY : period.from, until },
        S.lookBackOn(dayLabel(until)),
        period.name,
      ),
    setNumber: (moving: MovingLine, now: number) =>
      finish(
        { ...moving, now, before: { value: moving.now, date: TODAY } },
        S.changed,
        `${moving.name} ${now} ${moving.unit}`,
      ),
  };
}
