import type { ReactNode } from "react";
import { copy } from "@/content/index.ts";
import { SETUP_PARTS, type SetupPart, type SetupRead } from "@/lib/sync/setup-api.ts";
import { SetupMoment } from "./setup-moment.tsx";
import { SetupPage } from "./setup-page.tsx";
import { endLook, isDone, partValue } from "./setup-places.ts";
import { SetupRows } from "./setup-rows.tsx";

const words = copy.setup;

export interface SetupEndProps {
  name: string;
  read: SetupRead;
  rail: ReactNode;
  onPart: (part: SetupPart) => void;
  onOpen: () => void;
}

export function SetupEnd({ name, read, rail, onPart, onOpen }: SetupEndProps) {
  const rows = SETUP_PARTS.map((part) => ({
    title: words.parts[part],
    value: partValue(part, read),
    done: isDone(part, read),
    onOpen: () => onPart(part),
  }));
  return (
    <SetupPage look={endLook(read)} step="end" rail={rail}>
      <SetupMoment
        title={words.end(name)}
        text={rows.every(({ done }) => done) ? undefined : words.endSome}
        nextLabel={words.open(name)}
        onNext={onOpen}
      >
        <SetupRows rows={rows} />
      </SetupMoment>
    </SetupPage>
  );
}
