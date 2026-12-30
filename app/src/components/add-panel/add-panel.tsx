import styles from "./add-panel.module.css";
import { CheckIcon, PlusIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import clsx from "clsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import type { Mode } from "./add-mode.ts";
import { AddSurface } from "./add-surface.tsx";
import { useAddPanel } from "./use-add-panel.ts";
import { isRecording, type VoiceState } from "./use-voice.ts";
import { copy } from "@/content/index.ts";

function mainLabel(mode: Mode, editing: boolean, voiceStep: VoiceState) {
  if (isRecording(voiceStep)) return copy.voice.done;
  if (editing) return copy.common.save;
  return mode === "open" ? copy.common.close : copy.nav.add;
}

export function AddPanel({ layout = "tab" }: { layout?: "tab" | "rail" | "page" }) {
  const panel = useAddPanel();
  const { mode, busy, closing, editing, hold } = panel;
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const isClosed = mode === "closed";

  return (
    <div
      ref={setHost}
      className={clsx(
        styles.addPanel,
        layout !== "tab" && styles[layout],
        isClosed && styles.isClosed,
        mode === "open" && styles.isOpen,
        closing && styles.isClosing,
      )}
      hidden={layout === "page" && isClosed}
      data-mode={mode}
    >
      {!isClosed && (
        <button
          type="button"
          className={styles.addScrim}
          aria-label={copy.common.close}
          onClick={() => panel.close()}
        />
      )}
      {!isClosed && <AddSurface panel={panel} host={host} />}
      <button
        type="button"
        className={styles.addMain}
        aria-label={mainLabel(mode, editing, panel.voiceStep)}
        disabled={panel.voiceStep === "working"}
        aria-expanded={!isClosed}
        aria-busy={busy || undefined}
        onClick={panel.main}
        onPointerDown={hold.onPointerDown}
        onContextMenu={hold.onContextMenu}
      >
        <KindIcon
          name={isClosed ? "add" : "other"}
          icon={editing ? CheckIcon : PlusIcon}
          size="lg"
          variant={isClosed ? "primary" : "secondary"}
        />
        <span className={styles.label}>{copy.nav.add}</span>
      </button>
    </div>
  );
}
