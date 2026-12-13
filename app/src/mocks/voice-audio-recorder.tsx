import add from "@/components/add-panel/add-panel.module.css";
import tabs from "@/shell/tab-bar/tab-bar.module.css";
import clsx from "clsx";
import { CheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { copy } from "@/content/index.ts";
import { ReadyBar, ReadyText } from "./voice-audio-ready.tsx";
import { SPOKEN, VOICE_WORDS } from "./voice-audio-data.ts";
import { useLevels, useSeconds } from "./voice-audio-levels.ts";
import { RecordArea } from "./voice-audio-record-area.tsx";
import { RecordTools } from "./voice-audio-record-tools.tsx";

export type RecordStep = "recording" | "paused" | "working" | "ready";

const WORKING_MS = 1600;

export function MockRecorder({
  step: first = "recording",
  onAdd,
  onClose,
}: {
  step?: RecordStep;
  onAdd: () => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<RecordStep>(first);
  const [audio, setAudio] = useState(true);
  const live = step === "recording" || step === "paused";
  const [seconds] = useSeconds(step === "recording", first === "recording" ? 0 : SPOKEN.seconds);
  const levels = useLevels(live, step === "paused");

  function done() {
    setStep("working");
    setTimeout(() => setStep("ready"), WORKING_MS);
  }

  return (
    <nav className={tabs.tabbar} style={{ position: "fixed", insetInline: 0, bottom: 0 }}>
      <span />
      <span />
      <div className={add.addPanel} data-mode="journal">
        <button type="button" className={add.addScrim} aria-label="Close" onClick={onClose} />
        <div className={clsx(add.addSurface, add.addSurfaceJournal)}>
          {step === "ready" ? (
            <ReadyText />
          ) : (
            <RecordArea step={step} seconds={seconds} levels={levels} />
          )}
        </div>
        {step === "ready" && (
          <ReadyBar seconds={audio ? seconds : null} onRemove={() => setAudio(false)} />
        )}
        {live && (
          <RecordTools
            paused={step === "paused"}
            onPause={() => setStep(step === "paused" ? "recording" : "paused")}
            onDone={done}
          />
        )}
        <button
          type="button"
          className={add.addMain}
          aria-label={live ? VOICE_WORDS.done : copy.nav.add}
          disabled={step === "working"}
          onClick={live ? done : onAdd}
        >
          <KindIcon name="other" icon={CheckIcon} size="lg" variant="secondary" />
          <span className={add.label}>{copy.nav.add}</span>
        </button>
      </div>
    </nav>
  );
}
