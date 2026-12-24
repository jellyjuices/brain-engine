import { useState } from "react";
import clsx from "clsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { GoalsPage } from "@/screens/goals/goals-page.tsx";
import { JournalScreen } from "@/screens/journal/journal.tsx";
import screen from "@/shell/screen-host.module.css";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";
import { TabBar } from "@/shell/tab-bar/tab-bar.tsx";
import shell from "@/shell/shell-frame/shell-frame.module.css";
import { copy } from "@/content/index.ts";
import { LAYOUT_WORDS, TODO_ROWS } from "./layout-data.ts";
import { LayoutScenario } from "./layout-scenario.tsx";

export function LayoutAdd({ option }: { option: "n1" | "n2" }) {
  return (
    <LayoutScenario option={option}>
      <ShellFrame>
        <div className={screen.screenHost}>
          <main className={screen.screen} inert>
            <GoalsPage />
          </main>
        </div>
      </ShellFrame>
    </LayoutScenario>
  );
}

function TodosStandIn() {
  return (
    <>
      <PageHeader title={copy.nav.todos} />
      <div>
        <List>
          {TODO_ROWS.map((row) => (
            <ListRow key={row.title} title={row.title} sub={row.sub} chevron />
          ))}
        </List>
      </div>
    </>
  );
}

export function LayoutWidth({ option }: { option: "q1" | "q2" }) {
  const [page, setPage] = useState("goals");
  return (
    <LayoutScenario
      option={option}
      tools={
        <ViewTabs
          views={LAYOUT_WORDS.pages}
          value={page}
          onValueChange={setPage}
          label={LAYOUT_WORDS.pageSwitch}
        />
      }
    >
      <ShellFrame>
        <div className={screen.screenHost}>
          <main className={screen.screen} inert>
            {page === "goals" ? <GoalsPage /> : <TodosStandIn />}
          </main>
        </div>
      </ShellFrame>
    </LayoutScenario>
  );
}

export function LayoutJournal() {
  return (
    <LayoutScenario option="r1">
      <div className={shell.shell} data-layout="phone" inert>
        <div className={shell.main}>
          <div className={screen.screenHost}>
            <main className={clsx(screen.screen, screen.flush)}>
              <JournalScreen />
            </main>
          </div>
        </div>
        <TabBar />
      </div>
    </LayoutScenario>
  );
}
