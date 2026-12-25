import {
  ArrowsLeftRightIcon,
  HouseLineIcon,
  LockKeyIcon,
  TrayIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";

export function GoOnlineFacts() {
  const words = ONLINE_WORDS.facts;
  return (
    <List variant="plain" label={words.label}>
      <ListRow icon={HouseLineIcon} title={words.stay} sub={words.stayHint} />
      <ListRow icon={ArrowsLeftRightIcon} title={words.line} sub={words.lineHint} />
      <ListRow icon={TrayIcon} title={words.wait} sub={words.waitHint} />
      <ListRow icon={LockKeyIcon} title={words.lock} sub={words.lockHint} />
      <ListRow icon={UserCircleIcon} title={words.free} sub={words.freeHint} />
    </List>
  );
}
