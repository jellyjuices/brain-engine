import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import chipRow from "@/components/add-panel/add-chips.module.css";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import { DestinationChips } from "@/components/add-panel/destination-chips.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import drawerStyles from "@/components/mention-suggestions/mention-suggestions.module.css";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { copy } from "@/content/index.ts";
import { AddFrame } from "./add-frame.tsx";
import { LOOK, ORDER, WORDS, type Priority } from "./priority-look.ts";

const TEXT = "Call the dentist about the crown";
const HOMES: Suggestion[] = [
  { key: "health", kind: "subject", type: "area", title: "Health", value: "Health" },
  { key: "dr-lee", kind: "subject", type: "person", title: "Dr. Lee", value: "Dr. Lee" },
];

function next(p: Priority): Priority {
  return ORDER[(ORDER.indexOf(p) + 1) % ORDER.length] ?? "normal";
}

function PriorityAdd({ how }: { how: "drawer" | "tap" }) {
  const box = useRef<HTMLDivElement>(null);
  const [priority, setPriority] = useState<Priority>("normal");
  const [open, setOpen] = useState(false);
  const [home, setHome] = useState<string | null>(null);
  useEffect(() => {
    if (box.current && !box.current.textContent) box.current.textContent = TEXT;
  }, []);

  function onTool() {
    if (how === "tap") setPriority(next(priority));
    else setOpen(!open);
  }
  function pick(p: Priority) {
    setPriority(p);
    setOpen(false);
  }
  function onAdd() {
    setPriority("normal");
    setOpen(false);
    setHome(null);
  }

  const drawer = open && (
    <div className={drawerStyles.mentionSuggestions}>
      <List variant="ghost" label={WORDS.priority}>
        {ORDER.map((p) => (
          <ListRow
            key={p}
            icon={LOOK[p].icon}
            title={WORDS[p]}
            end={p === priority && <Icon icon={CheckIcon} />}
            onClick={() => pick(p)}
          />
        ))}
      </List>
    </div>
  );
  const chips = (
    <div className={chipRow.addChips} role="group" aria-label={copy.add.details}>
      {priority !== "normal" && (
        <Chip
          label={WORDS[priority]}
          variant="accent"
          icon={LOOK[priority].icon}
          onRemove={() => setPriority("normal")}
          removeLabel={WORDS.remove}
        />
      )}
      <DestinationChips suggestions={HOMES} picked={home} onPick={(s) => setHome(s?.key ?? null)} />
    </div>
  );
  return (
    <AddFrame
      kind="todo"
      box={box}
      chips={chips}
      drawer={drawer}
      end={
        <AddToolbarButton
          icon={LOOK[priority].icon}
          label={WORDS.priority}
          pressed={open || priority !== "normal"}
          onClick={onTool}
        />
      }
      onAdd={onAdd}
    />
  );
}

const meta = {
  title: "Mocks/Priority in Add",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const B1Drawer: Story = {
  name: "B1 Pick priority in the drawer",
  render: () => <PriorityAdd how="drawer" />,
};
export const B2Tap: Story = {
  name: "B2 Tap to change priority",
  render: () => <PriorityAdd how="tap" />,
};
