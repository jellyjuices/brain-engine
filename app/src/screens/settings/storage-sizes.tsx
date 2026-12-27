import type { CSSProperties } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { STORAGE_PARTS, type Storage } from "@/lib/sync/home-server-api.ts";
import { sizeText, storageTotal } from "@/lib/sync/storage-size.ts";
import styles from "./settings.module.css";

const SHADES = { recordings: 100, files: 55, notes: 25 };

function partColour(part: keyof Storage): CSSProperties {
  const shade = `color-mix(in oklch, var(--background-accent) ${SHADES[part]}%, var(--background-secondary))`;
  return { "--part-colour": shade } as CSSProperties;
}

export function StorageSizes({ storage }: { storage: Storage }) {
  const used = STORAGE_PARTS.filter((part) => storage[part] > 0);
  return (
    <>
      <div className={styles.stack}>
        <p className={styles.total}>{storageTotal(storage)}</p>
        <div className={styles.storage} aria-hidden="true">
          {used.map((part) => (
            <span
              key={part}
              className={styles.part}
              style={{ ...partColour(part), flexGrow: storage[part] }}
            />
          ))}
        </div>
      </div>
      <List>
        {STORAGE_PARTS.map((part) => {
          const { title, sub } = copy.settings.storageParts[part];
          return (
            <ListRow
              key={part}
              title={
                <span className={styles.keyed}>
                  <span className={styles.key} style={partColour(part)} />
                  {title}
                </span>
              }
              sub={sub}
              end={sizeText(storage[part])}
            />
          );
        })}
      </List>
    </>
  );
}
