import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";
import { copy } from "@/content/index.ts";

export function SettingsTop() {
  return (
    <>
      <PageHeader title={copy.settings.title} />
      <List>
        <LockAfterRow />
        <CareRow />
      </List>
    </>
  );
}
