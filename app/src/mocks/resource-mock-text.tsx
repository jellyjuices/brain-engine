import { useRef } from "react";
import { PaperclipIcon } from "@phosphor-icons/react";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { TextArea } from "@/components/field/text-area.tsx";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import wizard from "@/components/wizard-step/wizard-step.module.css";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";

const WORDS = {
  untitled: "Untitled",
  title: "Title",
  text: "Text",
  typeHere: "Type here",
  addFile: "Attach",
};

function noop() {}

const NO_ACTIONS = { bold: noop, italic: noop, list: noop, tag: noop, date: noop, link: noop };
const NOT_PRESSED = {
  bold: false,
  italic: false,
  list: false,
  tag: false,
  date: false,
  mention: false,
};

export interface ResourceTextProps {
  title: string;
  text: string;
  onTitle: (title: string) => void;
  onText: (text: string) => void;
  onClose: () => void;
  onNext: () => void;
}

export function ResourceText({ title, text, onTitle, onText, onClose, onNext }: ResourceTextProps) {
  const picker = useRef<HTMLInputElement>(null);

  function onFile(file: File) {
    if (!title) onTitle(file.name.replace(/\.[^.]+$/, ""));
    void file.text().then(onText);
  }

  return (
    <MockFrame>
      <div className={wizard.wizardStep}>
        <PageHeader
          title={
            title.trim() || text.trim().split(/\s+/).slice(0, 6).join(" ") || copy.add.resource
          }
          onBack={onClose}
        />
        <div className={wizard.body}>
          <input
            aria-label={WORDS.title}
            placeholder={WORDS.untitled}
            value={title}
            onChange={(e) => onTitle(e.target.value)}
            style={{
              all: "unset",
              color: "var(--text-secondary)",
              fontSize: "var(--font-size-body-sm)",
            }}
          />
          <TextArea
            aria-label={WORDS.text}
            placeholder={WORDS.typeHere}
            rows={8}
            value={text}
            onChange={(e) => onText(e.target.value)}
          />
          <FilePicker inputRef={picker} onFile={onFile} />
        </div>
        <AddToolbar
          variant="secondary"
          list={false}
          actions={NO_ACTIONS}
          pressed={NOT_PRESSED}
          drawer={null}
          end={
            <ToolbarButton
              icon={PaperclipIcon}
              label={WORDS.addFile}
              onClick={() => picker.current?.click()}
            />
          }
        />
        <footer className={wizard.foot}>
          <Button size="lg" block onClick={onNext}>
            {copy.common.done}
          </Button>
        </footer>
      </div>
    </MockFrame>
  );
}
