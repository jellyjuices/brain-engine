import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { todayIso } from "@/lib/notes/model.ts";
import { Calendar } from "./calendar.tsx";

export interface DayStepProps {
  title: string;
  value?: string;
  max?: string;
  onPick: (day: string) => void;
  onBack?: () => void;
}

export function DayStep({ title, value = todayIso(), max, onPick, onBack }: DayStepProps) {
  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      <Calendar today={todayIso()} max={max} value={value} onPick={onPick} />
    </>
  );
}
