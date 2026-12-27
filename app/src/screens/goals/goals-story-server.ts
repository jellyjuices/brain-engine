import { addDays, type GoalLists, type GoalStep, type GoalSummary } from "@shared/todos/index.ts";
import { inOrder } from "@/lib/notes/goal-order.ts";
import { todayIso } from "@/lib/notes/model.ts";

function goal(slug: string, title: string, more: Partial<GoalSummary> = {}): GoalSummary {
  return {
    path: `goals/${slug}.md`,
    title,
    status: more.state ?? "active",
    state: "active",
    backToday: false,
    areas: [],
    decisions: [],
    ...more,
  };
}

function inDays(days: number) {
  return addDays(todayIso(), days);
}

function next(slug: string, text: string, more: Partial<GoalStep> = {}): GoalStep {
  const path = `goals/${slug}.md`;
  return { text, done: false, path, goal: path, ref: `${path}::${text}`, ...more };
}

const ACTIVE = [
  goal("squat-more", "Squat more", {
    areas: ["fitness", "health"],
    description: "Get strong enough to lift heavy things at any age.",
    when: inDays(60),
    next: next("squat-more", "Buy a lifting belt", { due: inDays(0) }),
  }),
  goal("learn-spanish", "Learn Spanish", {
    areas: ["rest-and-fun"],
    when: "in the summer",
    next: next("learn-spanish", "Practise for 15 minutes", { every: "day", due: inDays(1) }),
  }),
  goal("paint-the-house", "Paint each room of the house before winter comes back", {
    areas: ["home"],
    description:
      "Give each room a fresh colour that goes with the floor and the old curtains, one room at a time, so the house feels new and warm when the cold days start.",
    when: inDays(500),
    next: next("paint-the-house", "Get three paint samples from the store on the corner", {
      priority: "high",
    }),
  }),
  goal("sleep-well", "Sleep well", {
    areas: ["health"],
    backToday: true,
    next: next("sleep-well", "Wash the blackout curtains"),
  }),
  goal("read-more", "Read more", { next: next("read-more", "Renew the library card") }),
];

const STOPPED = [
  goal("run-a-10k", "Run a 10K", { state: "paused", back: inDays(40), areas: ["fitness"] }),
  goal("fix-the-bike", "Fix the bike", { state: "done", stopped: inDays(-20), areas: ["home"] }),
  goal("sell-the-van", "Sell the van", { state: "archived", stopped: inDays(-400) }),
];

interface StoryStart {
  goals?: GoalSummary[];
  stopped?: GoalSummary[];
  answer?: "ready" | "never" | "offline" | "error";
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function storyFetch(start: StoryStart, real: typeof fetch): typeof fetch {
  let lists: GoalLists = { goals: start.goals ?? ACTIVE, stopped: start.stopped ?? STOPPED };
  let before = lists;
  const answers = {
    ready: () => reply(200, lists),
    error: () => reply(500, { error: "Something went wrong" }),
    never: () => new Promise<Response>(() => undefined),
    offline: () => Promise.reject(new TypeError("offline")),
  };

  function undo(): Response {
    lists = before;
    return reply(200, { line: "Undone" });
  }

  function order(init?: RequestInit): Response {
    before = lists;
    lists = { ...lists, goals: inOrder(lists.goals, JSON.parse(String(init?.body)).paths) };
    return reply(200, { undo_id: "story" });
  }

  const routes: Record<string, (init?: RequestInit) => Response | Promise<Response>> = {
    "/api/goals": answers[start.answer ?? "ready"],
    "/api/goal-ideas": () => reply(200, { ideas: [] }),
    "/api/goal-order": order,
    "/api/undo": undo,
  };

  return async (input, init) => {
    const route = routes[String(input)];
    return route ? route(init) : real(input, init);
  };
}

export function serveGoalsStory(start: StoryStart = {}) {
  return () => {
    const real = window.fetch;
    window.fetch = storyFetch(start, real);
    return () => {
      window.fetch = real;
    };
  };
}
