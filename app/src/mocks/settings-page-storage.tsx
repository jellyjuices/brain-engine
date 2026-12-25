import type { CSSProperties } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { sizeText, storageParts, storageTotal } from "./settings-page-data.ts";
import styles from "./settings-page.module.css";

const SHADES = [100, 55, 25];

function partColour(index: number): CSSProperties {
  const shade = `color-mix(in oklch, var(--background-accent) ${SHADES[index]}%, var(--background-secondary))`;
  return { "--part-colour": shade } as CSSProperties;
}

export function StoragePage({ fresh }: { fresh: boolean }) {
  const parts = storageParts(fresh);
  return (
    <>
      <div className={styles.stack}>
        <p className={styles.total}>{storageTotal(fresh)}</p>
        <div className={styles.storage} aria-hidden="true">
          {parts.map(
            ({ title, mb }, i) =>
              mb > 0 && (
                <span
                  key={title}
                  className={styles.part}
                  style={{ ...partColour(i), flexGrow: mb }}
                />
              ),
          )}
        </div>
      </div>
      <List>
        {parts.map(({ title, sub, mb }, i) => (
          <ListRow
            key={title}
            title={
              <span className={styles.keyed}>
                <span className={styles.key} style={partColour(i)} />
                {title}
              </span>
            }
            sub={sub}
            end={sizeText(mb)}
          />
        ))}
      </List>
    </>
  );
}
