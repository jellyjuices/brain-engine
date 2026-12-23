import { useEffect, useRef, useState } from "react";
import {
  APP_STEP,
  CHECKED_BEFORE,
  CHECKED_NOW,
  CHECKED_TODAY,
  NEW_VERSION,
  OLD_VERSION,
  type UpdateStart,
} from "./update-data.ts";

const STEP_MS = 1600;
const CHECK_MS = 1400;
const ON_NEW_VERSION = new Set(["done", "appFailed"]);

export function useUpdateMock(start: UpdateStart) {
  const [view, setView] = useState(start.view);
  const [step, setStep] = useState(start.step ?? 0);
  const [slow, setSlow] = useState(!!start.slow);
  const [checking, setChecking] = useState(!!start.checking);
  const [notesOpen, setNotesOpen] = useState(!!start.notesOpen);
  const [reloading, setReloading] = useState(false);
  const [appVersion, setAppVersion] = useState(OLD_VERSION);
  const [checkedAt, setCheckedAt] = useState(
    start.view === "noInternet" ? CHECKED_BEFORE : CHECKED_TODAY,
  );
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => clearTimeout(timer)), []);

  function later(ms: number, act: () => void) {
    timers.current.push(window.setTimeout(act, ms));
  }

  function runFrom(first: number) {
    setNotesOpen(false);
    setSlow(false);
    setStep(first);
    setView("running");
    for (let next = first + 1; next <= APP_STEP; next += 1)
      later((next - first) * STEP_MS, () => setStep(next));
    later((APP_STEP - first + 1) * STEP_MS, () => setView("done"));
  }

  function check() {
    setChecking(true);
    later(CHECK_MS, () => {
      setChecking(false);
      setCheckedAt(CHECKED_NOW);
      setView((now) => (now === "noInternet" ? "ready" : now));
    });
  }

  function load() {
    setView("loading");
    later(CHECK_MS, () => setView("current"));
  }

  function reload() {
    setReloading(true);
    later(CHECK_MS, () => {
      setReloading(false);
      setAppVersion(ON_NEW_VERSION.has(view) ? NEW_VERSION : OLD_VERSION);
    });
  }

  return {
    view,
    step,
    slow,
    checking,
    checkedAt,
    notesOpen,
    reloading,
    appVersion,
    version: ON_NEW_VERSION.has(view) ? NEW_VERSION : OLD_VERSION,
    setNotesOpen,
    check,
    load,
    reload,
    update: () => runFrom(0),
    retryApp: () => runFrom(APP_STEP),
  };
}

export type UpdateMockState = ReturnType<typeof useUpdateMock>;
