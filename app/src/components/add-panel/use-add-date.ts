import { useState } from "react";
import { dateSuggestions, type Suggestion } from "@/lib/notes/mention.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

const PICK_DAY: Suggestion = {
  key: "date:pick",
  kind: "date",
  title: copy.common.pickDay,
  value: "",
};

export function useAddDate() {
  const [date, setDate] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [calendar, setCalendar] = useState(false);

  function close() {
    setOpen(false);
    setCalendar(false);
  }

  function set(value: string) {
    setDate(value);
    close();
  }

  return {
    date,
    open,
    calendar: open && calendar,
    suggestions: open ? [...dateSuggestions(todayIso()), PICK_DAY] : [],
    toggle: () => (open ? close() : setOpen(true)),
    close,
    set,
    pick: (s: Suggestion) => (s.key === PICK_DAY.key ? setCalendar(true) : set(s.value)),
    clear: () => setDate(null),
  };
}
