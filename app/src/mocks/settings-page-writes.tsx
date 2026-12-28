import { List } from "@/components/list/list.tsx";
import { IntakePartRow } from "@/screens/settings/intake-part-row.tsx";
import type { PrivacySample } from "./settings-page-privacy-state.ts";
import { WRITES_WORDS } from "./settings-page-privacy-words.ts";

export function IntakeWritesPage({ privacy }: { privacy: PrivacySample }) {
  return (
    <List label={WRITES_WORDS.title}>
      {privacy.parts.map(({ slug, title, about, level }) => (
        <IntakePartRow
          key={slug}
          title={title}
          about={about}
          level={level}
          onPick={(next) => privacy.setLevel(slug, next)}
        />
      ))}
    </List>
  );
}
