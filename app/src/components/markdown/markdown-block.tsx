import { Fragment } from "react";
import { List } from "@/components/list/list.tsx";
import styles from "./markdown.module.css";
import { InlineText } from "./inline-text.tsx";
import { ListNodes } from "./list-nodes.tsx";
import { MarkdownTable } from "./markdown-table.tsx";
import { checkGroups } from "./list-tree.ts";
import type { MarkdownProps } from "./markdown.tsx";
import { PlainCheck } from "./plain-check.tsx";
import { inline, type Block } from "@/lib/notes/markdown.ts";

export function MarkdownBlock({
  block,
  path,
  renderTodo,
  isRow,
}: {
  block: Block;
  path: string;
  renderTodo?: MarkdownProps["renderTodo"];
  isRow?: MarkdownProps["isRow"];
}) {
  if (block.t === "heading") {
    const Tag = `h${Math.min(block.level + 1, 5)}` as "h2";
    return (
      <Tag className={styles.mdH}>
        <InlineText tokens={inline(block.text, path)} />
      </Tag>
    );
  }
  if (block.t === "para")
    return (
      <p>
        <InlineText tokens={inline(block.text, path)} />
      </p>
    );
  if (block.t === "quote")
    return (
      <blockquote>
        <InlineText tokens={inline(block.text, path)} />
      </blockquote>
    );
  if (block.t === "code")
    return (
      <pre>
        <code>{block.text}</code>
      </pre>
    );
  if (block.t === "hr") return <hr />;
  if (block.t === "table") return <MarkdownTable head={block.head} rows={block.rows} path={path} />;
  return (
    <div className={styles.mdList}>
      {checkGroups(block.items, isRow).map((group, i) =>
        group.kind === "checks" ? (
          <div key={i} className={styles.mdChecks}>
            <List>
              {group.items.map((item, j) => (
                <Fragment key={j}>
                  {renderTodo?.(item) ?? (
                    <PlainCheck text={item.text} checked={!!item.checked} from={path} />
                  )}
                </Fragment>
              ))}
            </List>
          </div>
        ) : (
          <ListNodes key={i} nodes={group.nodes} ordered={group.ordered} from={path} />
        ),
      )}
    </div>
  );
}
