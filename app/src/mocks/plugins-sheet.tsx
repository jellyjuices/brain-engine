import { useState } from "react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  copyText,
  emptyField,
  PLUGIN_WORDS,
  pluginStatus,
  typedValues,
  withValues,
  type MockPlugin,
  type PluginField,
} from "./plugins-data.ts";
import styles from "./plugins-mock.module.css";

function CopyField({
  plugin,
  field,
  onCopied,
}: {
  plugin: MockPlugin;
  field: PluginField;
  onCopied: () => void;
}) {
  const empty = emptyField(plugin);
  const shown = field.private ? PLUGIN_WORDS.hidden : copyText(plugin, field);

  function copyIt() {
    toast(PLUGIN_WORDS.copied(field.label));
    onCopied();
  }

  return (
    <div className={styles.field}>
      <List>
        <ListRow
          title={
            <>
              {field.label}
              <span className={styles.value}>
                {empty ? PLUGIN_WORDS.fillFirst(empty.label) : shown}
              </span>
            </>
          }
          end={
            <Button
              variant="outlined"
              size="sm"
              disabled={!!empty}
              aria-label={PLUGIN_WORDS.copyField(field.label)}
              onClick={copyIt}
            >
              {PLUGIN_WORDS.copy}
            </Button>
          }
        />
      </List>
      <p className={styles.help}>{field.help}</p>
    </div>
  );
}

function TypedField({
  field,
  value,
  onChange,
}: {
  field: PluginField;
  value: string;
  onChange: (value: string) => void;
}) {
  const secret = field.kind === "secret";
  return (
    <div className={styles.field}>
      <TextField
        label={field.label}
        value={value}
        secret={secret}
        placeholder={secret && field.value ? PLUGIN_WORDS.keyKept : undefined}
        autoCapitalize="off"
        onChange={onChange}
      />
      <p className={styles.help}>{field.help}</p>
    </div>
  );
}

function startDraft(plugin: MockPlugin): Record<string, string> {
  const shown = plugin.setup.filter((field) => field.kind === "text");
  return Object.fromEntries(shown.map((field) => [field.key, field.value ?? ""]));
}

export function PluginSheet({
  plugin,
  onChange,
  onClose,
}: {
  plugin: MockPlugin;
  onChange: (plugin: MockPlugin) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => startDraft(plugin));
  const { state, fix } = pluginStatus(plugin);
  const typed = Object.keys(typedValues(plugin)).length > 0;
  const withDraft = withValues(plugin, draft);

  function save() {
    onChange(withDraft);
    setDraft(startDraft(withDraft));
    toast(PLUGIN_WORDS.saved(plugin.title));
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => open || onClose()}
      title={plugin.title}
      hideTitle
      closeLabel={copy.common.close}
    >
      <SheetHead title={plugin.title} />
      <p className={styles.help}>{plugin.does}</p>
      <List>
        <ListRow
          title={<span id="plugin-sheet-use">{PLUGIN_WORDS.use(plugin.title)}</span>}
          sub={PLUGIN_WORDS.states[state]}
          end={
            <Switch
              on={plugin.on}
              labelledBy="plugin-sheet-use"
              onToggle={() => onChange({ ...plugin, on: !plugin.on })}
            />
          }
        />
      </List>
      {state === "broken" && fix && <Banner tone="alert" message={fix} />}
      {plugin.setup.map((field) =>
        field.kind === "copy" ? (
          <CopyField
            key={field.key}
            plugin={withDraft}
            field={field}
            onCopied={() => onChange({ ...plugin, copied: true })}
          />
        ) : (
          <TypedField
            key={field.key}
            field={field}
            value={draft[field.key] ?? ""}
            onChange={(value) => setDraft({ ...draft, [field.key]: value })}
          />
        ),
      )}
      {typed && (
        <SheetActions>
          <Button onClick={save}>{PLUGIN_WORDS.save(plugin.title)}</Button>
        </SheetActions>
      )}
    </Sheet>
  );
}
