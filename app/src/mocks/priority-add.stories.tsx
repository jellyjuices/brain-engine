import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import chipRow from "@/components/add-panel/add-chips.module.css";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import { DestinationChips } from "@/components/add-panel/destination-chips.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import drawerStyles from "@/components/mention-suggestions/mention-suggestions.module.css";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { copy } from "@/content/index.ts";
import { AddFrame } from "./add-frame.tsx";
import { ORDER, PRIORITY_ICON, WORDS, type Priority } from "./priority-look.ts";
import { PriorityTag } from "./priority-tag.tsx";

const TEXT = "Call the dentist about the crown";
const HOMES: Suggestion[] = [
  { key: "health", kind: "subject", type: "area", title: "Health", value: "Health" },
  { key: "dr-lee", kind: "subject", type: "person", title: "Dr. Lee", value: "Dr. Lee" },
];

function PriorityAdd() {
  const box = useRef<HTMLDivElement>(null);
  const [priority, setPriority] = useState<Priority>("normal");
  const [open, setOpen] = useState(true);
  const [home, setHome] = useState<string | null>(null);
  useEffect(() => {
    if (box.current && !box.current.textContent) box.current.textContent = TEXT;
  }, []);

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
      <PriorityTag priority={priority} onRemove={() => setPriority("normal")} />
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
          icon={PRIORITY_ICON}
          label={WORDS.priority}
          pressed={open || priority !== "normal"}
          onClick={() => setOpen(!open)}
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
  render: () => <PriorityAdd />,
};
