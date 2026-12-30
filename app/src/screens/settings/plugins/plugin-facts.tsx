import {
  EyeIcon,
  ListChecksIcon,
  PencilSimpleIcon,
  UserCircleIcon,
} from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";

const words = copy.plugins;

export function PluginFacts({ plugin }: { plugin: Plugin }) {
  const { title, reads, changes, needs, connect, on } = plugin;
  const needsFirst = on ? undefined : needs;
  if (!reads && !changes && !needsFirst && !connect) return null;
  return (
    <List variant="plain" label={title}>
      {reads && <ListRow icon={EyeIcon} title={words.reads} sub={reads} />}
      {changes && <ListRow icon={PencilSimpleIcon} title={words.changes} sub={changes} />}
      {needsFirst && <ListRow icon={ListChecksIcon} title={words.needs} sub={needsFirst} />}
      {connect && <ListRow icon={UserCircleIcon} title={words.howYouConnect} sub={connect} />}
    </List>
  );
}
