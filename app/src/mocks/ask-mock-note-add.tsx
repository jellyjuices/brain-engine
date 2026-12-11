import { useEffect, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { AddSurface } from "@/components/add-panel/add-surface.tsx";
import { useAddPanel } from "@/components/add-panel/use-add-panel.ts";
import add from "@/components/add-panel/add-panel.module.css";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import tabs from "@/shell/tab-bar/tab-bar.module.css";
import { NOTES } from "./ask-mock-data.ts";

export function MockNoteAdd({
  text,
  onSave,
  onClose,
}: {
  text?: string;
  onSave: (text: string) => void;
  onClose: () => void;
}) {
  const real = useAddPanel();
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  function save() {
    const text = real.reader.current?.().text;
    if (text) onSave(text);
    else onClose();
  }
  const panel = {
    ...real,
    mode: "note" as const,
    about: NOTES[0]!,
    target: text ? { text } : null,
    editing: true,
    submit: save,
  };
  useEffect(() => {
    requestAnimationFrame(() => real.box.current?.focus());
  }, [real.box]);
  return (
    <nav className={tabs.tabbar} style={{ position: "fixed", insetInline: 0, bottom: 0 }}>
      <span />
      <span />
      <div ref={setHost} className={add.addPanel} data-mode="note">
        <button type="button" className={add.addScrim} aria-label="Close" onClick={onClose} />
        <AddSurface panel={panel} host={host} />
        <button type="button" className={add.addMain} aria-label="Save" onClick={save}>
          <KindIcon name="other" icon={CheckIcon} size="lg" variant="secondary" />
          <span className={add.label}>Add</span>
        </button>
      </div>
    </nav>
  );
}
