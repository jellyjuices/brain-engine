import type { StoredNote } from "@/lib/notes/model.ts";
import { bodyOf, inDays, sampleNote } from "./desktop-notes.ts";

function runningGoals(): StoredNote[] {
  return [
    sampleNote("goals/run-a-10-km-race.md", "Goal", "Run a 10 km race", {
      description: "The May race by the lake",
      meta: {
        status: "active",
        areas: ["health"],
        when: inDays(135),
        why: "I want the energy to keep up with the kids.",
      },
      body: bodyOf({
        Targets: [
          `- [x] Run 5 km without a stop · done ${inDays(-9)}`,
          "- [ ] Run 8 km in under an hour",
          `  - [x] Run 6 km · done ${inDays(-2)}`,
          "  - [ ] Run 7 km",
          "- [ ] Sign up for the May race",
        ],
        "To-dos": [
          `- [ ] Buy running shoes · due ${inDays(2)}`,
          `- [ ] Long run with the club · due ${inDays(2)} · every week`,
        ],
        People: ["- [Mika Laine](../people/mika-laine.md) · runs with me"],
        Groups: ["- [Swim club](../groups/swim-club.md)"],
        Wins: [`- ${inDays(-15)} · Ran three times in one week`],
        Notes: ["Train three times a week. Rest on Monday."],
      }),
    }),
    sampleNote("goals/cook-at-home-again.md", "Goal", "Cook at home again", {
      description: "A kitchen that works for four people",
      meta: {
        status: "active",
        areas: ["home", "health"],
        when: inDays(60),
        why: "We eat better and spend less when we cook together.",
      },
      body: bodyOf({
        Targets: [
          "- [ ] Finish the counters",
          "  - [ ] Choose the tile",
          "  - [ ] Fit the sink",
          "- [ ] Cook four dinners in one week",
        ],
        Projects: ["- [Kitchen reno](../projects/kitchen-reno.md)"],
        People: ["- [Theo Brandt](../people/theo-brandt.md) · contractor"],
      }),
    }),
    sampleNote("goals/work-four-days.md", "Goal", "Work four days a week", {
      meta: {
        status: "active",
        areas: ["career"],
        when: "in the spring",
        why: "I want one free day for the garden and the kids.",
      },
      body: bodyOf({
        Targets: ["- [ ] Agree on the new contract"],
        "To-dos": [`- [ ] Write down what a four-day week costs · due ${inDays(5)}`],
        People: ["- [Noor Haddad](../people/noor-haddad.md) · signs the contract"],
      }),
    }),
  ];
}

function stoppedGoals(): StoredNote[] {
  return [
    sampleNote("goals/learn-the-cello.md", "Goal", "Learn the cello", {
      meta: { status: "paused", areas: ["rest-and-fun"], back: inDays(40) },
    }),
    sampleNote("goals/sell-the-camper.md", "Goal", "Sell the camper", {
      meta: { status: "done", areas: ["home"], stopped: inDays(-32) },
    }),
  ];
}

export function goalNotes(): StoredNote[] {
  return [...runningGoals(), ...stoppedGoals()];
}
