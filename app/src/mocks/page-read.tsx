import noteStyles from "@/screens/note/note.module.css";
import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { Button } from "@/components/button/button.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { NoteBody } from "@/screens/note/note-body.tsx";
import { copy } from "@/content/index.ts";
import { MOCK_NOTES } from "./one-editor-data.ts";

function stay() {}

export function PageRead({ note, onEdit }: { note: StoredNote; onEdit: () => void }) {
  return (
    <>
      <PageHeader
        onBack={stay}
        action={<IconButton icon={PencilSimpleIcon} label={copy.common.edit} onClick={onEdit} />}
      />
      <NoteIntro note={note} notes={MOCK_NOTES} />
      <NoteBody note={note} />
      <div className={noteStyles.addHere}>
        <Button
          variant="outlined"
          icon={PlusIcon}
          block
          onClick={() => requestAdd({ into: note.path })}
        >
          {copy.add.addHere}
        </Button>
      </div>
    </>
  );
}
