import { EyeIcon, ListChecksIcon, PencilSimpleIcon, UserCircleIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { MockPlugin } from "./plugins-data.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";

export function PluginFacts({ plugin }: { plugin: MockPlugin }) {
  const { title, reads, changes, needs, on, signIn } = plugin;
  return (
    <List variant="plain" label={title}>
      <ListRow icon={EyeIcon} title={PLUGIN_WORDS.reads} sub={reads} />
      <ListRow icon={PencilSimpleIcon} title={PLUGIN_WORDS.changes} sub={changes} />
      {!on && <ListRow icon={ListChecksIcon} title={PLUGIN_WORDS.needs} sub={needs} />}
      {signIn && <ListRow icon={UserCircleIcon} title={PLUGIN_WORDS.signIn} sub={signIn} />}
    </List>
  );
}
