import styles from "./view-tabs.module.css";
import { Tabs } from "goose-ds";
import type { ReactNode } from "react";
import { useRevealActiveTab } from "./use-reveal-active-tab.ts";
import { OWN_SWIPE } from "@/hooks/use-tab-swipe.ts";

export type View = { value: string; label: string; disabled?: boolean };

export type ViewTabsProps = {
  views: View[];
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  renderPanel?: (value: string) => ReactNode;
};

const CLASS_NAMES = {
  list: styles.list,
  tab: styles.trigger,
  indicator: styles.pill,
  panel: styles.panel,
};

export const ViewTabs = ({ views, value, onValueChange, label, renderPanel }: ViewTabsProps) => {
  const listRef = useRevealActiveTab(value);
  return (
    <Tabs
      value={value}
      onValueChange={onValueChange}
      label={label}
      classNames={CLASS_NAMES}
      listProps={{ ref: listRef, ...OWN_SWIPE }}
      tabs={views.map((view) => ({
        value: view.value,
        label: view.label,
        disabled: view.disabled,
        panel: renderPanel?.(view.value),
      }))}
    />
  );
};
