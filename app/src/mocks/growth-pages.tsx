import { useState } from "react";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { changedPairs, GROWTH_WORDS, type GrowthLens } from "./growth-data.ts";
import { GrowthPair } from "./growth-pair.tsx";
import styles from "./growth-mock.module.css";

type Page = { name: "glance" } | { name: "view" } | { name: "lens"; slug: string; from: Page };

export function GrowthPages({ lenses }: { lenses: GrowthLens[] }) {
  const [page, setPage] = useState<Page>({ name: "glance" });
  if (page.name === "view")
    return (
      <ThenAndNow
        lenses={lenses}
        onBack={() => setPage({ name: "glance" })}
        onOpen={(slug) => setPage({ name: "lens", slug, from: page })}
      />
    );
  const lens = page.name === "lens" && lenses.find((l) => l.slug === page.slug);
  if (page.name === "lens" && lens)
    return <LensPage lens={lens} onBack={() => setPage(page.from)} />;
  const count = changedPairs(lenses).length;
  return (
    <>
      <PageHeader title={GROWTH_WORDS.glance} onBack={() => setPage({ name: "glance" })} />
      <p className={styles.intro}>{GROWTH_WORDS.glanceText}</p>
      <List>
        <ListRow
          icon={ArrowsLeftRightIcon}
          shape="person"
          title={GROWTH_WORDS.view}
          sub={count ? GROWTH_WORDS.pairs(count) : GROWTH_WORDS.noPairs}
          chevron
          onClick={() => setPage({ name: "view" })}
        />
      </List>
      <SectionHeader title={GROWTH_WORDS.lenses} />
      <List>
        {lenses.map((l) => (
          <ListRow
            key={l.slug}
            title={l.title}
            chevron
            onClick={() => setPage({ name: "lens", slug: l.slug, from: page })}
          />
        ))}
      </List>
    </>
  );
}

function ThenAndNow({
  lenses,
  onBack,
  onOpen,
}: {
  lenses: GrowthLens[];
  onBack: () => void;
  onOpen: (slug: string) => void;
}) {
  const pairs = changedPairs(lenses);
  return (
    <>
      <PageHeader title={GROWTH_WORDS.view} sub={GROWTH_WORDS.viewSub} onBack={onBack} />
      {pairs.length === 0 ? (
        <EmptyState title={GROWTH_WORDS.noPairs} body={GROWTH_WORDS.noPairsBody} />
      ) : (
        <List>
          {pairs.map(({ lens, line, later }) => (
            <GrowthPair
              key={`${lens.slug}-${later.date}`}
              line={line}
              later={[later]}
              about={lens.title}
              onOpen={() => onOpen(lens.slug)}
            />
          ))}
        </List>
      )}
    </>
  );
}

function LensPage({ lens, onBack }: { lens: GrowthLens; onBack: () => void }) {
  return (
    <>
      <PageHeader title={lens.title} onBack={onBack} />
      <List>
        {lens.lines.map((line) => (
          <GrowthPair key={line.date} line={line} later={line.later} />
        ))}
      </List>
    </>
  );
}
