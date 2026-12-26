import { useEffect, useEffectEvent, useRef, type FocusEvent } from "react";

const CHECKBOX = "[role='checkbox']";
const ROW_LINK = "a[href^='/']";

interface Place {
  el: HTMLElement;
  row: number;
}

function isShown(el: Element): boolean {
  return el.isConnected && !el.closest("[inert]");
}

function hasLostFocus(): boolean {
  const { activeElement } = document;
  return !activeElement || activeElement === document.body || !isShown(activeElement);
}

function shownRows(list: HTMLElement): HTMLElement[] {
  return [...list.querySelectorAll("li")].filter(isShown);
}

function placeOf(list: HTMLElement, el: HTMLElement): Place {
  return { el, row: shownRows(list).findIndex((row) => row.contains(el)) };
}

function controlAt(list: HTMLElement, place: Place | null): HTMLElement {
  if (!place || isShown(place.el)) return place?.el ?? list;
  if (place.row < 0) return list;
  const rows = shownRows(list);
  const row = rows[Math.min(place.row, rows.length - 1)];
  const checkbox = place.el.matches(CHECKBOX) && row?.querySelector<HTMLElement>(CHECKBOX);
  return checkbox || row?.querySelector<HTMLElement>(ROW_LINK) || list;
}

export function useKeptFocus(itemKey: string, split: boolean) {
  const list = useRef<HTMLElement>(null);
  const item = useRef<HTMLElement>(null);
  const inList = useRef<Place | null>(null);
  const last = useRef<HTMLElement | null>(null);
  const wasInItem = useRef(false);

  function targetPane(): HTMLElement | null {
    if (item.current && (wasInItem.current || !split)) return item.current;
    return split || wasInItem.current ? list.current : null;
  }

  function restoreFocus() {
    const pane = targetPane();
    if (!pane) return;
    const target = pane === list.current ? controlAt(pane, inList.current) : pane;
    target.focus({ preventScroll: target === pane });
  }

  function keepFocus() {
    if (!last.current) return;
    if (!isShown(last.current)) {
      if (hasLostFocus()) restoreFocus();
      return;
    }
    if (list.current?.contains(last.current)) inList.current = placeOf(list.current, last.current);
  }

  const onPageChange = useEffectEvent(keepFocus);

  useEffect(() => {
    item.current?.scrollTo?.({ top: 0 });
  }, [itemKey]);

  useEffect(keepFocus);

  useEffect(() => {
    const sheets = new MutationObserver(() => onPageChange());
    sheets.observe(document.body, { childList: true });
    return () => sheets.disconnect();
  }, []);

  function onFocus({ target }: FocusEvent<HTMLElement>) {
    const isInItem = !!item.current?.contains(target);
    if (!isInItem && !list.current?.contains(target)) return;
    last.current = target;
    wasInItem.current = isInItem;
    if (!isInItem && list.current) inList.current = placeOf(list.current, target);
  }

  return { list, item, onFocus };
}
