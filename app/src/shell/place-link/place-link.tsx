import styles from "./place-link.module.css";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { useRoute } from "@/hooks/use-route.ts";
import { goTab } from "@/lib/platform/router.ts";
import type { Place } from "@/shell/places.ts";

export interface PlaceLinkProps {
  place: Place;
  variant: "tab" | "rail" | "icon";
}

export function PlaceLink({ place, variant }: PlaceLinkProps) {
  const { name } = useRoute();
  const iconOnly = variant === "icon";
  const current = place.screens.includes(name);
  return (
    <a
      className={clsx(styles.placeLink, styles[variant])}
      href={place.href}
      onClick={(e) => {
        e.preventDefault();
        goTab(place.href);
      }}
      aria-current={current ? "page" : undefined}
      aria-label={iconOnly ? place.label : undefined}
    >
      <Icon icon={place.icon} weight={current ? (place.currentWeight ?? "fill") : undefined} />
      {!iconOnly && <span>{place.label}</span>}
    </a>
  );
}
