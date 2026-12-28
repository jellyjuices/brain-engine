import type { StoredNote } from "@/lib/notes/model.ts";
import { bodyOf, inDays, sampleNote } from "./desktop-notes.ts";

function events(): StoredNote[] {
  return [
    sampleNote("events/counter-fitting.md", "Event", "Counter fitting", {
      description: "Theo fits the new counters",
      area: "home",
      meta: {
        date: inDays(20),
        status: "upcoming",
        with: ["[Theo Brandt](../people/theo-brandt.md)"],
      },
      body: bodyOf({ Projects: ["- [Kitchen reno](../projects/kitchen-reno.md)"] }),
    }),
    sampleNote("events/piano-recital.md", "Event", "Piano recital", {
      description: "Mika's older boy plays third",
      tags: ["family"],
      meta: { date: inDays(33), status: "upcoming" },
    }),
    sampleNote("events/swim-club-dinner.md", "Event", "Swim club dinner", {
      description: "The café at the rec centre",
      meta: {
        date: inDays(29),
        status: "upcoming",
        with: ["[Mika Laine](../people/mika-laine.md)"],
      },
    }),
  ];
}

function decisions(): StoredNote[] {
  return [
    sampleNote("decisions/move-the-sink.md", "Decision", "Do we move the sink under the window?", {
      area: "home",
      status: "open",
      meta: { status: "open", decide_by: inDays(6) },
      body: "The plumber needs an answer before the counters arrive.",
    }),
    sampleNote("decisions/four-day-contract.md", "Decision", "Do I take the four-day contract?", {
      area: "career",
      status: "open",
      meta: { status: "open" },
      body: "Less money, one free day each week.",
    }),
    sampleNote("decisions/keep-the-van.md", "Decision", "Do we keep the old van?", {
      area: "home",
      status: "decided",
      meta: { status: "decided", decided: inDays(-27) },
      body: "We keep it for one more year.",
    }),
  ];
}

function writings(): StoredNote[] {
  return [
    sampleNote("journal/walk-after-the-dentist.md", "Journal", "Walk after the dentist", {
      tags: ["walks", "health"],
      meta: { date: inDays(-6), link: "people/mika-laine.md" },
      body: "Walked home with [Mika Laine](../people/mika-laine.md) after the dentist.\n\nI felt calm today, better than last week.",
    }),
    sampleNote("journal/slow-sunday.md", "Journal", "Slow Sunday", {
      meta: { date: inDays(-12) },
      body: "Coffee, two chapters and a long call. No screens until noon.",
    }),
    sampleNote("resources/counter-quote.md", "Note", "Counter quote", {
      description: "Three materials with prices",
      body: "Oak is the lowest price. Stone takes three weeks longer.",
    }),
    sampleNote("me/energy.md", "Lens", "Energy", {
      description: "What gives it and what takes it",
      body: "Morning swims give it. Late screens take it.",
    }),
    sampleNote("me/strengths.md", "Lens", "Strengths", {
      description: "What others come to you for",
      body: "Clear plans and calm phone calls.",
    }),
    sampleNote(".archive/bathroom-reno.md", "Project", "Bathroom reno", {
      description: "Finished in October 2026",
    }),
  ];
}

function capture(slug: string, text: string, days: number): StoredNote {
  return sampleNote(`inbox/${slug}.md`, "Capture", text, {
    body: text,
    modified: inDays(days),
  });
}

function inbox(): StoredNote[] {
  return [
    capture("counter-colour", "Ask Theo if the counters come in a darker oak", 0),
    capture("swim-times", "The rec centre changes the early swim to 6:30", 0),
    capture("van-noise", "The old van makes a noise when it turns left", -1),
    capture("gift-idea", "Ceramics class as a gift", -1),
  ];
}

export function recordNotes(): StoredNote[] {
  return [...events(), ...decisions(), ...writings(), ...inbox()];
}
