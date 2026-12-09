import { SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { folderSummaries } from "@/lib/notes/folders.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { FOLDERS, type Folder } from "@/screens/brain/folders.ts";
import { NOTES } from "./ask-mock-data.ts";
import type { Go } from "./ask-mock-go.ts";
import { MockPage } from "./ask-mock-page.tsx";
import { ASK_WORDS } from "./ask-mock-words.ts";

export function MockBrain({ go }: { go: Go }) {
  const rows = folderSummaries(NOTES, FOLDERS);
  return (
    <MockPage
      header={
        <PageHeader
          title={copy.nav.brain}
          action={
            <Button variant="outlined" size="sm" icon={SparkleIcon} onClick={() => go("ask")}>
              {ASK_WORDS.title}
            </Button>
          }
        />
      }
    >
      <List>
        {rows.map((f) => (
          <ListRow
            key={f.folder}
            {...folderLook(f.folder)}
            title={copy.notes.folders[f.folder as Folder]}
            sub={f.count === 1 ? copy.common.oneNote : copy.common.noteCount(f.count)}
            chevron
            onClick={() => f.folder === "people" && go("person")}
          />
        ))}
      </List>
    </MockPage>
  );
}
