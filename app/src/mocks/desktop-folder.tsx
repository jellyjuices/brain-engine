import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { typeLook, type KindLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { ADD_IN, isFolder } from "@/screens/brain/folders.ts";
import { OpenCountChip } from "@/screens/brain/open-count-chip.tsx";
import { BRAIN_WORDS, brainLook, brainTitle, type BrainView } from "./brain-tab-data.ts";
import { decidedIn, itemsIn, type FolderItem } from "./desktop-brain-data.ts";
import styles from "./desktop.module.css";

function ItemRows({ items, look, open }: { items: FolderItem[]; look?: KindLook; open?: string }) {
  return (
    <List>
      {items.map((item) => (
        <ListRow
          key={item.path}
          {...(look ?? typeLook(item.type))}
          title={item.title}
          sub={item.sub || undefined}
          end={<OpenCountChip open={item.open ?? 0} />}
          current={item.path === open}
          href={noteHref(item.path)}
          chevron
        />
      ))}
    </List>
  );
}

function AddHere({ view }: { view: BrainView }) {
  if (!isFolder(view)) return null;
  const add = ADD_IN[view];
  const label = copy.notes.addIn[view as keyof typeof copy.notes.addIn];
  if (!add) return null;
  return (
    <Button variant="secondary" icon={PlusIcon} onClick={() => void add()}>
      {label}
    </Button>
  );
}

export interface DesktopFolderProps {
  view: Exclude<BrainView, "wins">;
  open?: string;
  onBack?: () => void;
}

export function DesktopFolder({ view, open, onBack }: DesktopFolderProps) {
  const saved = useNotes();
  const notes = saved ?? [];
  const items = itemsIn(notes, view);
  const decided = view === "decisions" ? decidedIn(notes) : [];
  const isArchive = view === "archive";
  const look = isArchive ? undefined : brainLook(view);
  return (
    <>
      <PageHeader
        title={isArchive ? copy.notes.archive : brainTitle(view)}
        onBack={onBack}
        action={<AddHere view={view} />}
      />
      {saved && !items.length && !decided.length && (
        <div className={styles.center}>
          <EmptyState title={copy.notes.emptyFolder} />
        </div>
      )}
      {items.length > 0 && <ItemRows items={items} look={look} open={open} />}
      {decided.length > 0 && (
        <section>
          <SectionHeader title={BRAIN_WORDS.decided} count={decided.length} />
          <ItemRows items={decided} look={look} open={open} />
        </section>
      )}
    </>
  );
}
