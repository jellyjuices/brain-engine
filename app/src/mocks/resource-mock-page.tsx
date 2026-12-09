import { DotsThreeIcon, PlusIcon } from "@phosphor-icons/react";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { Button } from "@/components/button/button.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { checkHref, sectionCounts } from "@/lib/notes/found-rows.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { FileBody } from "@/screens/note/file-body.tsx";
import page from "@/screens/note/note.module.css";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";
import { ENRICH, NOTE, SPLIT, TITLE, TODO_TEXT } from "./resource-mock-data.ts";

export type PageState = "waiting" | "working" | "failed" | "ready" | "off" | "added";

function stop() {
  void confirmSheet(
    "Stop finding to-dos and notes?",
    `${TITLE} stays in Resources. Nothing is added.`,
    [
      { id: "keep", label: "Keep going", variant: "outlined" },
      { id: "stop", label: "Stop", variant: "danger" },
    ],
  ).then((id) => id === "stop" && toast("Stopped. Nothing added."));
}

function AskRow({ state }: { state: PageState }) {
  const look = kindLook("resource");
  if (state === "waiting") return <ListRow {...look} title="Waits its turn" sub="You can leave." />;
  if (state === "working")
    return (
      <ListRow {...look} title={copy.found.reading} sub="You can leave." busy onClick={stop} />
    );
  return <ListRow {...look} title="Could not read" sub="Tap to try again." onClick={() => {}} />;
}

function AddedTodos() {
  return (
    <section>
      <SectionHeader title={copy.found.sections.todo} count={1} />
      <List variant="plain">
        <TodoRow
          title={TODO_TEXT}
          tag="Health"
          start={<Checkbox label={TODO_TEXT} onCheckedChange={() => {}} />}
        />
      </List>
    </section>
  );
}

function ReadyAsks() {
  return (
    <>
      <section>
        <SectionHeader title={copy.sort.todosFound} />
        <List>
          <ListRow
            {...kindLook("resource")}
            title={copy.found.summary(sectionCounts(SPLIT.items ?? []))}
            mark={copy.found.ready}
            href={checkHref(SPLIT.id)}
          />
        </List>
      </section>
      <section>
        <SectionHeader title={copy.sort.notesAdded} />
        <List>
          <ListRow
            {...kindLook("resource")}
            title={copy.found.summary(sectionCounts(ENRICH.items ?? []))}
            mark={copy.found.ready}
            href={checkHref(ENRICH.id)}
          />
        </List>
      </section>
    </>
  );
}

export function ResourcePage({ state }: { state: PageState }) {
  const pending = state === "waiting" || state === "working" || state === "failed";
  return (
    <MockFrame>
      <PageHeader
        onBack={() => {}}
        action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={() => {}} />}
      />
      <NoteIntro note={NOTE} notes={[NOTE]} />
      <FileBody note={NOTE} />
      {pending && (
        <section>
          <SectionHeader title={copy.sort.todosFound} />
          <List>
            <AskRow state={state} />
          </List>
        </section>
      )}
      {state === "ready" && <ReadyAsks />}
      {state === "added" && <AddedTodos />}
      <div className={page.addHere}>
        <Button
          variant="outlined"
          icon={PlusIcon}
          block
          onClick={() => requestAdd({ into: NOTE.path })}
        >
          {`Add a to-do from ${TITLE}`}
        </Button>
      </div>
    </MockFrame>
  );
}
