import { LockKeyIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { oneFieldSheet, type FieldHelp } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { LockedNotePage, LockGate } from "./settings-page-locked.tsx";
import { OpenRow, usePageNav, type PageTree } from "./settings-page-nest.tsx";
import { closedTitle, notesHolding } from "./settings-page-privacy-data.ts";
import type { PrivacySample } from "./settings-page-privacy-state.ts";
import { LOCKED_WORDS, SENSITIVE_WORDS } from "./settings-page-privacy-words.ts";
import type { SettingsSample } from "./settings-page-state.ts";

const MANY_NOTES = 1 / 3;

function wordHelp({ notes, words }: PrivacySample, typed: string): FieldHelp {
  if (!typed) return { text: SENSITIVE_WORDS.matches };
  if (words.some((word) => word.toLowerCase() === typed.toLowerCase()))
    return { text: SENSITIVE_WORDS.onList(typed), refuses: true };
  const count = notesHolding(notes, [typed]).length;
  if (count === 0) return { text: SENSITIVE_WORDS.locksNone };
  const locks = SENSITIVE_WORDS.locks(count, notes.length);
  if (count <= notes.length * MANY_NOTES) return { text: locks };
  return { text: `${locks} ${SENSITIVE_WORDS.tooMany}`, tone: "alert" };
}

async function addSensitiveWord(privacy: PrivacySample) {
  const word = await oneFieldSheet({
    title: SENSITIVE_WORDS.sheetTitle,
    label: SENSITIVE_WORDS.label,
    button: SENSITIVE_WORDS.addYes,
    help: (typed) => wordHelp(privacy, typed),
  });
  if (!word) return;
  privacy.addWord(word);
  toast(SENSITIVE_WORDS.added(word, notesHolding(privacy.notes, [word]).length));
}

function SensitivePage({ sample }: { sample: SettingsSample }) {
  const { finger, privacy } = sample;
  const { notes, words, wordsOpen, openWords } = privacy;
  if (!wordsOpen)
    return (
      <LockGate
        title={LOCKED_WORDS.listTitle}
        body={LOCKED_WORDS.listBody(finger)}
        finger={finger}
        onOpen={openWords}
      />
    );
  if (words.length === 0)
    return (
      <EmptyState
        title={SENSITIVE_WORDS.none}
        body={SENSITIVE_WORDS.noneBody}
        action={
          <Button icon={PlusIcon} onClick={() => void addSensitiveWord(privacy)}>
            {SENSITIVE_WORDS.add}
          </Button>
        }
      />
    );
  return (
    <List label={SENSITIVE_WORDS.title}>
      {words.map((word) => (
        <OpenRow
          key={word}
          page={`word-${word}`}
          title={word}
          sub={SENSITIVE_WORDS.notesLocked(notesHolding(notes, [word]).length)}
        />
      ))}
      <ListRow
        variant="primary"
        icon={PlusIcon}
        title={SENSITIVE_WORDS.add}
        onClick={() => void addSensitiveWord(privacy)}
      />
    </List>
  );
}

function WordPage({ word, privacy }: { word: string; privacy: PrivacySample }) {
  const { back } = usePageNav();
  const { notes, words, deleteWord } = privacy;
  const holding = notesHolding(notes, [word]);
  const others = words.filter((other) => other !== word);

  function deleteBody(): string {
    if (holding.length === 0) return SENSITIVE_WORDS.opensNone;
    const kept = notesHolding(holding, others).length;
    const opened = holding.length - kept;
    return [
      opened > 0 && SENSITIVE_WORDS.opens(opened),
      kept > 0 && SENSITIVE_WORDS.staysLocked(kept),
    ]
      .filter(Boolean)
      .join(" ");
  }

  async function askToDelete() {
    const answer = await confirmSheet(SENSITIVE_WORDS.deleteAsk(word), deleteBody(), [
      { id: "keep", label: SENSITIVE_WORDS.keep, variant: "outlined" },
      { id: "delete", label: SENSITIVE_WORDS.delete, variant: "danger" },
    ]);
    if (answer !== "delete") return;
    back();
    deleteWord(word);
    toast(SENSITIVE_WORDS.deleted(word));
  }

  return (
    <>
      {holding.length === 0 ? (
        <EmptyState title={SENSITIVE_WORDS.noNotes} body={SENSITIVE_WORDS.noNotesBody} />
      ) : (
        <List label={SENSITIVE_WORDS.notesLocked(holding.length)}>
          {holding.map((note) => (
            <OpenRow
              key={note.id}
              page={`locked-${word}-${note.id}`}
              {...typeLook(note.type)}
              title={closedTitle(note, words)}
              sub={LOCKED_WORDS.locked}
              end={<Icon icon={LockKeyIcon} />}
            />
          ))}
        </List>
      )}
      <Button block variant="danger" onClick={() => void askToDelete()}>
        {SENSITIVE_WORDS.delete}
      </Button>
    </>
  );
}

export function sensitivePages(sample: SettingsSample): PageTree {
  const { finger, privacy } = sample;
  const pages: PageTree = {
    sensitive: {
      parent: "privacy",
      title: SENSITIVE_WORDS.title,
      sub: SENSITIVE_WORDS.hint,
      body: <SensitivePage sample={sample} />,
    },
  };
  for (const word of privacy.words) {
    const holding = notesHolding(privacy.notes, [word]);
    pages[`word-${word}`] = {
      parent: "sensitive",
      title: SENSITIVE_WORDS.quoted(word),
      sub: SENSITIVE_WORDS.notesLocked(holding.length),
      body: <WordPage word={word} privacy={privacy} />,
    };
    for (const note of holding) {
      const title = closedTitle(note, privacy.words);
      pages[`locked-${word}-${note.id}`] = {
        parent: `word-${word}`,
        title,
        ownHeader: true,
        body: <LockedNotePage note={note} closedTitle={title} finger={finger} />,
      };
    }
  }
  return pages;
}
