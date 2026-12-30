import { CopyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { PluginField } from "@/lib/sync/plugins-api.ts";

const words = copy.plugins;

export interface PluginCopyRowProps {
  field: PluginField;
  onCopy: () => Promise<unknown>;
}

function shownValue({ unavailable, caution, value }: PluginField): string | undefined {
  if (unavailable) return words.states.planned;
  return caution ? words.hidden : value;
}

export function PluginCopyRow({ field, onCopy }: PluginCopyRowProps) {
  const { busy, run } = useGuarded();
  return (
    <ListRow
      title={field.label}
      sub={shownValue(field)}
      end={
        <Button
          variant="outlined"
          size="sm"
          icon={CopyIcon}
          aria-label={words.copyField(field.label)}
          disabled={busy || field.unavailable}
          onClick={() => void run(onCopy)}
        >
          {copy.common.copy}
        </Button>
      }
    />
  );
}
