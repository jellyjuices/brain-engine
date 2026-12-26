import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { PHASES, type MockStart, type MockTrack } from "./intake-track-data.ts";
import { TRACK_WORDS } from "./intake-track-words.ts";

type Place = "asking" | "closing" | "away";

function otherTrack(track: MockTrack): MockTrack {
  return track === "work" ? "self" : "work";
}

export function useIntakeTrack(start: MockStart) {
  const [spot, setSpot] = useState({ ...start, at: 0 });
  const [place, setPlace] = useState<Place>("asking");
  const [words, setWords] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(start.saved ?? 0);
  const [moves, setMoves] = useState(0);

  const phases = PHASES[spot.track];
  const phase = phases[spot.phase];
  const question = phase?.questions[spot.at];
  const next = otherTrack(spot.track);
  const hasOther = !spot.covered.includes(next);

  function move() {
    setMoves(moves + 1);
    if (phase?.questions[spot.at + 1]) return setSpot({ ...spot, at: spot.at + 1 });
    const covered = phases[spot.phase + 1] ? spot.covered : [...spot.covered, spot.track];
    setSpot({ ...spot, phase: spot.phase + 1, at: 0, covered });
  }

  function type(text: string) {
    if (question) setWords({ ...words, [question]: text });
  }

  function answer() {
    type("");
    setSaved(saved + 1);
    move();
  }

  function skip() {
    if (question && words[question]?.trim()) toast(TRACK_WORDS.skipped);
    move();
  }

  function startOther() {
    setMoves(moves + 1);
    setSpot({ ...spot, track: next, phase: 0, at: 0 });
  }

  function done() {
    if (!phase && hasOther) startOther();
    setPlace("closing");
  }

  function open() {
    setSaved(0);
    setPlace("asking");
  }

  return {
    track: spot.track,
    phases,
    phase,
    phaseAt: spot.phase,
    question,
    hasOther,
    place,
    typed: question ? (words[question] ?? "") : "",
    saved,
    moves,
    type,
    answer,
    skip,
    startOther,
    done,
    open,
    keepGoing: () => setPlace("asking"),
    close: () => setPlace("away"),
  };
}
