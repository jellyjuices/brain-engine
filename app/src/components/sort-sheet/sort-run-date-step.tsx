import { WhenPicker } from "@/components/when-picker/when-picker.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

export interface SortRunDateStepProps {
  now: string;
  onBack: () => void;
  onPick: (when: string) => void;
}

export function SortRunDateStep({ now, onBack, onPick }: SortRunDateStepProps) {
  return (
    <>
      <SheetHead title={copy.sort.pickDate} onBack={onBack} />
      <WhenPicker
        now={now}
        choices={["today", "tomorrow", "friday", "nextWeek", "someday"]}
        onPick={onPick}
      />
    </>
  );
}
