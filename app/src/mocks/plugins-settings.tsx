import { CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import type { MockPlugin, PluginField } from "./plugins-data.ts";
import { copyText } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import type { PluginBox } from "./use-plugins.ts";

export function PluginSettings({ plugin, box }: { plugin: MockPlugin; box: PluginBox }) {
  async function edit({ key, label, kind, value = "" }: PluginField) {
    const secret = kind === "secret";
    const words = {
      title: PLUGIN_WORDS.change(label),
      label,
      button: PLUGIN_WORDS.save,
      secret,
    };
    const typed = await oneFieldSheet(words, secret ? "" : value);
    if (!typed) return;
    box.saveValue(plugin, key, typed);
    toast(PLUGIN_WORDS.saved(label));
  }

  function row(field: PluginField) {
    const { key, label, kind, caution, value } = field;
    if (kind !== "copy")
      return (
        <ListRow
          key={key}
          title={label}
          sub={kind === "secret" ? PLUGIN_WORDS.keyOnServer : value}
          chevron
          onClick={() => void edit(field)}
        />
      );
    return (
      <ListRow
        key={key}
        title={label}
        sub={caution ? PLUGIN_WORDS.hidden : copyText(plugin, field)}
        end={
          <Button
            variant="outlined"
            size="sm"
            icon={CopyIcon}
            aria-label={PLUGIN_WORDS.copyField(label)}
            onClick={() => toast(PLUGIN_WORDS.copied(label))}
          >
            {PLUGIN_WORDS.copy}
          </Button>
        }
      />
    );
  }

  return (
    <section>
      <SectionHeader title={PLUGIN_WORDS.settings} />
      <List label={PLUGIN_WORDS.settings}>{plugin.setup.map(row)}</List>
    </section>
  );
}
