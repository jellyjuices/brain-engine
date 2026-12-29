import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import type { StepperStep } from "@/components/stepper/stepper.tsx";
import { copy } from "@/content/index.ts";
import { SETUP_PARTS, type SetupPart, type SetupRead } from "@/lib/sync/setup-api.ts";

const words = copy.setup;

export type SetupPlace = "welcome" | SetupPart | "end";

export function isDone(part: SetupPart, { agent, answers, address }: SetupRead): boolean {
  if (part === "agent") return !!agent && (agent.kind !== "other" || !!address);
  return part === "intake" ? answers > 0 : !!address;
}

function isLeft(part: SetupPart, read: SetupRead): boolean {
  return !isDone(part, read) && !read.skipped.includes(part);
}

export function nextPlace(read: SetupRead): SetupPlace {
  return SETUP_PARTS.find((part) => isLeft(part, read)) ?? "end";
}

export function firstPlace(read: SetupRead): SetupPlace {
  return SETUP_PARTS.every((part) => isLeft(part, read)) ? "welcome" : nextPlace(read);
}

export function railSteps(place: SetupPlace, read: SetupRead): StepperStep[] {
  function stateOf(part: SetupPart): StepperStep["state"] {
    if (isDone(part, read)) return "done";
    if (part === place) return "current";
    return isLeft(part, read) ? "waiting" : "later";
  }
  return [
    { title: words.brain, state: "done" },
    ...SETUP_PARTS.map((part) => ({ title: words.parts[part], state: stateOf(part) })),
  ];
}

export function partValue(part: SetupPart, read: SetupRead): string {
  const { agent, answers, address } = read;
  if (part === "intake") return answers ? words.saved(answers) : words.notStarted;
  if (part === "devices") return address ?? words.notSetUp;
  if (!agent) return words.notSetUp;
  return isDone(part, read) ? agent.name : words.waitsForOnline;
}

export function endLook(read: SetupRead): HomeSceneProps {
  const helper = read.agent?.kind === "local" ? "home" : "away";
  return {
    moment: "ready",
    helper: isDone("agent", read) ? helper : undefined,
    answers: isDone("intake", read),
    devices: isDone("devices", read),
  };
}
