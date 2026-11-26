import { useState } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { careOn, setCareOn } from "@/lib/platform/care.ts";
import { copy } from "@/content/index.ts";

export function CareRow() {
  const [on, setOn] = useState(careOn);

  function toggle() {
    setCareOn(!on);
    setOn(!on);
  }

  return (
    <ListRow
      title={<span id="care-label">{copy.settings.care}</span>}
      sub={copy.settings.careHint}
      end={<Switch on={on} labelledBy="care-label" onToggle={toggle} />}
    />
  );
}
