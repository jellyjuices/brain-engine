import { createContext, use, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import styles from "./settings-page-nest.module.css";

export interface NestedPage {
  title: string;
  sub?: string;
  summary?: string;
  fault?: string;
  parent?: string;
  action?: ReactNode;
  ownHeader?: boolean;
  body: ReactNode;
}

export type PageTree = Record<string, NestedPage>;

interface PageNav {
  trail: string[];
  open: (page: string) => void;
  back: () => void;
}

export interface NestedPagesProps {
  pages: PageTree;
  root: string;
  besideRoot?: string;
  onLeave?: () => void;
}

const PageNavContext = createContext<PageNav | null>(null);

export function usePageNav(): PageNav {
  const nav = use(PageNavContext);
  if (!nav) throw new Error("usePageNav needs a NestedPages parent");
  return nav;
}

function trailTo(pages: PageTree, root: string, page: string): string[] {
  const trail = [page];
  while (trail[0] !== root) trail.unshift(pages[trail[0]!]?.parent ?? root);
  return trail;
}

export function OpenRow({ page, ...row }: { page: string } & Omit<ListRowProps, "onClick">) {
  const { trail, open } = usePageNav();
  return <ListRow {...row} chevron current={trail.includes(page)} onClick={() => open(page)} />;
}

function PageView({
  page,
  glow,
  onBack,
}: {
  page: NestedPage;
  glow?: boolean;
  onBack?: () => void;
}) {
  if (page.ownHeader) return <div className={styles.ownHeader}>{page.body}</div>;
  return (
    <>
      <PageHeader
        title={page.title}
        sub={page.sub}
        action={page.action}
        glow={glow}
        onBack={onBack}
      />
      <div className={styles.body}>{page.body}</div>
    </>
  );
}

function useScrollPlaces(shown: string) {
  const places = useRef<Record<string, number>>({});
  const goal = useRef<number | null>(null);
  const view = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (goal.current === null) return;
    view.current?.focus({ preventScroll: true });
    window.scrollTo(0, goal.current);
    goal.current = null;
  }, [shown]);

  function leaveFor(next: string, goesBack: boolean) {
    places.current[shown] = window.scrollY;
    goal.current = goesBack ? (places.current[next] ?? 0) : 0;
  }

  return { view, leaveFor };
}

export function NestedPages({ pages, root, besideRoot, onLeave }: NestedPagesProps) {
  const wide = useShellLayout() === "wide" && besideRoot !== undefined;
  const [picked, setPicked] = useState(root);
  const known = pages[picked] ? picked : root;
  const shown = wide && known === root ? besideRoot : known;
  const trail = trailTo(pages, root, shown);
  const parent = trail.at(-2);

  const { view, leaveFor } = useScrollPlaces(shown);

  function move(next: string, goesBack = false) {
    if (next === shown) return;
    leaveFor(next, goesBack);
    setPicked(next);
  }

  function back() {
    if (parent) move(parent, true);
  }

  const topBack = wide ? undefined : onLeave;
  const goesUp = trail.length > (wide ? 2 : 1);
  return (
    <PageNavContext value={{ trail, open: (page) => move(page), back }}>
      <div className={wide ? styles.wide : undefined}>
        {wide && (
          <div className={styles.side}>
            <PageView page={pages[root]!} onBack={onLeave} />
          </div>
        )}
        <div key={shown} ref={view} tabIndex={-1} className={styles.page}>
          <PageView page={pages[shown]!} glow={!wide} onBack={goesUp ? back : topBack} />
        </div>
      </div>
    </PageNavContext>
  );
}
