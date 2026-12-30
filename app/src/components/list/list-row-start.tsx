import type { Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import { AreaSwatch } from "@/components/area-swatch/area-swatch.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import {
  KindIcon,
  type KindIconName,
  type KindIconState,
} from "@/components/kind-icon/kind-icon.tsx";
import styles from "./list-row.module.css";

export interface ListRowStartProps {
  icon?: PhosphorIcon | null;
  shape?: Exclude<KindIconName, "add">;
  state?: KindIconState;
  areas?: string[];
  checked?: boolean;
}

export function ListRowStart({ icon, shape, state, areas, checked }: ListRowStartProps) {
  return (
    <>
      {checked !== undefined && <Checkbox shape="square" checked={checked} />}
      {areas && shape && <AreaSwatch areas={areas} shape={`kind-${shape}`} />}
      {icon !== undefined && shape && (
        <KindIcon name={shape} icon={icon ?? undefined} state={state} />
      )}
      {icon && !shape && (
        <span className={styles.icon}>
          <Icon icon={icon} />
        </span>
      )}
    </>
  );
}
