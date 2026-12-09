import { useRef } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TextArea } from "@/components/field/text-area.tsx";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import wizard from "@/components/wizard-step/wizard-step.module.css";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";

const WORDS = {
  untitled: "Untitled",
  title: "Title",
  text: "Text",
  typeHere: "Type here",
  addFile: "Add a text file",
  fileHint: ".txt or .md, up to 60 KB",
  next: "Next",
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
  const step = copy.sort.stepOf(1, 2);

  function onFile(file: File) {
    if (!title) onTitle(file.name.replace(/\.[^.]+$/, ""));
    void file.text().then(onText);
  }

  return (
    <MockFrame>
      <div className={wizard.wizardStep}>
        <PageHeader
          title={title || WORDS.untitled}
          titleLabel={WORDS.title}
          onRename={onTitle}
          onBack={onClose}
          action={<p className={wizard.countText}>{step}</p>}
        />
        <ProgressBar label={step} done={1} total={2} size="step" />
        <div className={wizard.body}>
          <TextArea
            aria-label={WORDS.text}
            placeholder={WORDS.typeHere}
            rows={8}
            value={text}
            onChange={(e) => onText(e.target.value)}
          />
          <List>
            <ListRow
              icon={UploadSimpleIcon}
              title={WORDS.addFile}
              sub={WORDS.fileHint}
              onClick={() => picker.current?.click()}
            />
          </List>
          <FilePicker inputRef={picker} onFile={onFile} />
        </div>
        <footer className={wizard.foot}>
          <Button size="lg" block onClick={onNext}>
            {WORDS.next}
          </Button>
        </footer>
      </div>
    </MockFrame>
  );
}
