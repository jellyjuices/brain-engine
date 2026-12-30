import styles from "./resource.module.css";
import { useRef, useState } from "react";
import { PaperclipIcon } from "@/components/icons/phosphor/index.ts";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { Button } from "@/components/button/button.tsx";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import {
  addResourceText,
  fileTitle,
  readTextFile,
  resourceName,
} from "@/lib/flows/add/create-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { namesAsLinks } from "@/lib/notes/link-names.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";
import { copy } from "@/content/index.ts";

export function ResourceScreen() {
  const box = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const notes = useNotes();
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const { busy, run } = useGuarded();
  const words = useLiveText({
    box,
    from: "resources/new.md",
    blocks: "note",
    tags,
    setTags,
    pick: pickLink,
    kinds: null,
  });
  const { mentions } = words;

  function onFile(file: File) {
    void readTextFile(file).then((text) => {
      if (text === null) return;
      if (!title) setTitle(fileTitle(file.name));
      words.insert({ text, ownLine: true });
    });
  }

  function add() {
    const body = namesAsLinks(words.read(), "resources/new.md", words.names(), notes ?? []);
    const tagLine = tags.map((t) => `#${t}`).join(" ");
    const text = tagLine ? `${body}\n\n${tagLine}` : body;
    void run(() => addResourceText(text, title), { stayBusy: Boolean });
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={resourceName(title, words.text)}
        fallback="/add"
        action={
          <Button size="sm" busy={busy} onClick={add}>
            {copy.common.done}
          </Button>
        }
      />
      <input
        className={styles.title}
        aria-label={copy.add.resourceTitle}
        placeholder={copy.add.untitled}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <AddInput
        ref={box}
        variant="secondary"
        words={{ label: copy.add.resourceText, hint: copy.add.resourcePlaceholder }}
        {...words.events}
      />
      <AddToolbar
        variant="secondary"
        list={false}
        actions={{ ...words, date: () => words.insertFrom(pickDate) }}
        pressed={toolPressed(words)}
        drawer={<MentionDrawer mentions={mentions} />}
        end={
          <ToolbarButton
            icon={PaperclipIcon}
            label={copy.add.attach}
            onClick={() => picker.current?.click()}
          />
        }
      />
      <FilePicker inputRef={picker} onFile={onFile} />
    </div>
  );
}
