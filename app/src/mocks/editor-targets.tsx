import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import type { EditorTarget } from "./editor-data.ts";

export function EditorTargets({
  targets,
  onChange,
}: {
  targets: EditorTarget[];
  onChange: (targets: EditorTarget[]) => void;
}) {
  function toggle(picked: EditorTarget) {
    onChange(targets.map((t) => (t === picked ? { ...t, done: !t.done } : t)));
  }

  return (
    <section>
      <SectionHeader size="sm" title={copy.goals.targets} count={targets.length} />
      <List label={copy.goals.targets}>
        {targets.map((target) => (
          <ListRow
            key={target.title}
            size="sm"
            title={target.title}
            checked={target.done}
            onClick={() => toggle(target)}
          />
        ))}
      </List>
    </section>
  );
}
