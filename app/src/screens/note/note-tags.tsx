import styles from "./note.module.css";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { navigate } from "@/lib/platform/router.ts";
import { noteTags } from "@shared/tags/index.ts";

export function NoteTags({ note }: { note: StoredNote }) {
  const tags = noteTags(note.body, note.tags);
  if (tags.length === 0) return null;
  return (
    <div className={styles.tags}>
      <Chips>
        {tags.map((t) => (
          <Chip
            key={t.slug}
            label={`#${t.word}`}
            onClick={() => navigate("find", { q: `#${t.word}` })}
          />
        ))}
      </Chips>
    </div>
  );
}
