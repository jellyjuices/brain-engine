import styles from "./add-toolbar.module.css";
import {
  AtIcon,
  CalendarDotsIcon,
  HashIcon,
  ListBulletsIcon,
  TextBIcon,
  TextItalicIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Toolbar } from "@/components/toolbar/toolbar.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import { keepFocus } from "./keep-focus.ts";
import { copy } from "@/content/index.ts";

export interface AddToolbarActions {
  bold: () => void;
  italic: () => void;
  list: () => void;
  tag: () => void;
  date: () => void;
  link: () => void;
}

export type AddToolbarPressed = Record<
  "bold" | "italic" | "list" | "tag" | "date" | "mention",
  boolean
>;

const TOOLS = [
  { id: "bold", pressed: "bold", icon: TextBIcon, label: copy.add.bold },
  { id: "italic", pressed: "italic", icon: TextItalicIcon, label: copy.add.italic },
  { id: "list", pressed: "list", icon: ListBulletsIcon, label: copy.add.list },
  { id: "tag", pressed: "tag", icon: HashIcon, label: copy.common.tag },
  { id: "date", pressed: "date", icon: CalendarDotsIcon, label: copy.notes.insertDate },
  { id: "link", pressed: "mention", icon: AtIcon, label: copy.add.mention },
] as const;

export function AddToolbar({
  variant = "primary",
  list = true,
  actions,
  pressed,
  drawer,
  details,
  extra,
  end,
}: {
  list?: boolean;
  actions: AddToolbarActions;
  pressed: AddToolbarPressed;
  drawer: ReactNode;
  extra?: ReactNode;
  end?: ReactNode;
} & ({ variant?: "primary"; details?: never } | { variant: "secondary"; details?: ReactNode })) {
  const shown = TOOLS.filter((tool) => list || tool.id !== "list");

  if (variant === "secondary")
    return (
      <div className={styles.pageBar} onPointerDown={keepFocus} onMouseDown={keepFocus}>
        {drawer}
        <Toolbar label={copy.add.format} meta={details}>
          {shown.map((tool) => (
            <ToolbarButton
              key={tool.id}
              icon={tool.icon}
              label={tool.label}
              pressed={pressed[tool.pressed]}
              onClick={actions[tool.id]}
            />
          ))}
          {extra}
          {end && <div className={styles.end}>{end}</div>}
        </Toolbar>
      </div>
    );

  return (
    <div className={styles.addToolbar} onPointerDown={keepFocus} onMouseDown={keepFocus}>
      {drawer}
      <div className={styles.tools} role="toolbar" aria-label={copy.add.format}>
        {shown.map((tool) => (
          <AddToolbarButton
            key={tool.id}
            icon={tool.icon}
            label={tool.label}
            pressed={pressed[tool.pressed]}
            onClick={actions[tool.id]}
          />
        ))}
        {extra}
        {end && <div className={styles.end}>{end}</div>}
      </div>
    </div>
  );
}
