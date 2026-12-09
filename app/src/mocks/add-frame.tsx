import { useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { PlusIcon } from "@phosphor-icons/react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import panel from "@/components/add-panel/add-panel.module.css";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { BRAIN, FIND, GOALS, TODOS } from "@/shell/places.ts";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import tabs from "@/shell/tab-bar/tab-bar.module.css";
import { copy } from "@/content/index.ts";

function none() {}

const ACTIONS = { bold: none, italic: none, list: none, tag: none, date: none, link: none };
const PRESSED = {
  bold: false,
  italic: false,
  list: false,
  tag: false,
  date: false,
  mention: false,
};

export interface AddFrameProps {
  kind: "todo" | "journal";
  box: RefObject<HTMLDivElement | null>;
  hint?: string;
  chips?: ReactNode;
  drawer?: ReactNode;
  end?: ReactNode;
  onAdd: () => void;
}

export function AddFrame({ kind, box, hint, chips, drawer, end, onAdd }: AddFrameProps) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const label = kind === "todo" ? copy.add.todo : copy.add.journal;
  const bar = (
    <AddToolbar
      list={kind === "journal"}
      actions={ACTIONS}
      pressed={PRESSED}
      drawer={drawer}
      end={end && <span style={{ display: "flex" }}>{end}</span>}
    />
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ minHeight: "100dvh" }} />
      <nav className={tabs.tabbar} aria-label={copy.nav.main}>
        <PlaceLink place={TODOS} variant="tab" />
        <PlaceLink place={GOALS} variant="tab" />
        <div ref={setHost} className={panel.addPanel} data-mode={kind}>
          <button type="button" className={panel.addScrim} aria-label={copy.common.close} />
          <div
            className={clsx(
              panel.addSurface,
              kind === "todo" ? panel.addSurfaceTodo : panel.addSurfaceJournal,
            )}
          >
            {chips}
            <AddInput
              ref={box}
              kind={kind}
              words={hint ? { label, hint } : undefined}
              onInput={none}
              onPaste={none}
              onSelect={none}
              onKeyDown={none}
            />
          </div>
          <button
            type="button"
            className={panel.addMain}
            aria-label={copy.nav.add}
            aria-expanded
            onClick={onAdd}
          >
            <KindIcon name="other" icon={PlusIcon} size="lg" variant="secondary" />
            <span className={panel.label}>{copy.nav.add}</span>
          </button>
          {host && createPortal(bar, host)}
        </div>
        <PlaceLink place={FIND} variant="tab" />
        <PlaceLink place={BRAIN} variant="tab" />
      </nav>
    </div>
  );
}
