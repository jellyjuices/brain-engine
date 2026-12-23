import styles from "./markdown.module.css";
import { InlineText } from "./inline-text.tsx";
import { inline } from "@/lib/notes/markdown.ts";

interface MarkdownTableProps {
  head: string[];
  rows: string[][];
  path: string;
}

export function MarkdownTable({ head, rows, path }: MarkdownTableProps) {
  return (
    <div className={styles.mdTable}>
      <table>
        <thead>
          <tr>
            {head.map((cell, i) => (
              <th key={i}>
                <InlineText tokens={inline(cell, path)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>
                  <InlineText tokens={inline(cell, path)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
