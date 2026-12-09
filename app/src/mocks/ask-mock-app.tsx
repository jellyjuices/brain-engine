import { useState } from "react";
import { MockAsk, type AskMock } from "./ask-mock-ask.tsx";
import { MockBrain } from "./ask-mock-brain.tsx";
import { MockFind, type FindMock } from "./ask-mock-find.tsx";
import type { Go, Screen } from "./ask-mock-go.ts";
import { MockPerson } from "./ask-mock-person.tsx";
import { MockTimeline, type TimelineMock } from "./ask-mock-timeline.tsx";

type MockAppProps = {
  start: Screen;
  find?: FindMock;
  ask?: AskMock;
  timeline?: TimelineMock;
};

export function MockApp({
  start,
  find = { q: "", helper: true },
  ask = {},
  timeline = {},
}: MockAppProps) {
  const [trail, setTrail] = useState<Screen[]>([start]);
  const screen = trail.at(-1) ?? start;
  function go(to: Parameters<Go>[0]) {
    setTrail((now) => (to === "back" ? now.slice(0, -1) : [...now, to]));
  }
  if (screen === "find") return <MockFind {...find} go={go} />;
  if (screen === "ask") return <MockAsk {...(trail.length > 1 ? {} : ask)} go={go} />;
  if (screen === "brain") return <MockBrain go={go} />;
  if (screen === "person") return <MockPerson go={go} />;
  return <MockTimeline {...(trail.length > 1 ? {} : timeline)} go={go} />;
}
