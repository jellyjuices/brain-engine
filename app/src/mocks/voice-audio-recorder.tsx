import add from "@/components/add-panel/add-panel.module.css";
import bar from "@/components/add-panel/add-toolbar.module.css";
import input from "@/components/add-input/add-input.module.css";
import tabs from "@/shell/tab-bar/tab-bar.module.css";
import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { CheckIcon, PauseIcon, RecordIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { copy } from "@/content/index.ts";
import { ReadyBar, ReadyText } from "./voice-audio-ready.tsx";
import { SPOKEN, VOICE_WORDS } from "./voice-audio-data.ts";
import { clock, useLevels, useSeconds } from "./voice-audio-levels.ts";
import { SoundWave } from "./voice-audio-wave.tsx";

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
            <div
              className={clsx(input.addInput, input.addInputJournal, styles.recordArea)}
              role="status"
            >
              <p className={clsx(styles.recordState, step === "paused" && styles.isPaused)}>
                {step !== "working" && <span className={styles.dot} />}
                {step === "working" ? VOICE_WORDS.working : clock(seconds)}
                {step === "paused" && ` · ${VOICE_WORDS.paused}`}
              </p>
              <SoundWave levels={levels} quiet={step !== "recording"} />
            </div>
          )}
        </div>
        {step === "ready" && (
          <ReadyBar seconds={audio ? seconds : null} onRemove={() => setAudio(false)} />
        )}
        {live && (
          <div className={bar.addToolbar}>
            <div className={bar.tools} role="toolbar" aria-label={VOICE_WORDS.recording}>
              <AddToolbarButton
                icon={step === "paused" ? RecordIcon : PauseIcon}
                label={step === "paused" ? VOICE_WORDS.resume : VOICE_WORDS.pause}
                pressed={step === "paused"}
                onClick={() => setStep(step === "paused" ? "recording" : "paused")}
              />
              <div className={bar.end}>
                <AddToolbarButton
                  icon={CheckIcon}
                  label={VOICE_WORDS.done}
                  pressed
                  onClick={done}
                />
              </div>
            </div>
          </div>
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
