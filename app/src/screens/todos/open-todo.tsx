import { DotsThreeIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { PropertyList } from "@/components/property-list/property-list.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { copy } from "@/content/index.ts";
import { openTodo, tickTodo } from "@/lib/flows/todos/todo-flow.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { closedCard } from "@/lib/notes/closed-card.ts";
import { isLocked } from "@/lib/notes/locks.ts";
import { todoProperties } from "@/lib/notes/properties.ts";
import { cardBesideTodo } from "@/lib/notes/todo-card.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { goalOf, refOfTodo, type ViewTodo } from "@/lib/notes/todo-views.ts";

const PICKERS = { when: "day", link: "move", priority: "priority" } as const;

export interface OpenTodoProps {
  todo: ViewTodo;
  now: string;
  picked: boolean;
  onBack?: () => void;
}

export function OpenTodo({ todo, now, picked, onBack }: OpenTodoProps) {
  const notes = useNotes() ?? [];
  const ref = refOfTodo(todo);
  const goal = goalOf(todo);
  const home = notes.find((note) => note.path === todo.path);
  const card =
    home && !isLocked(home) && closedCard(cardBesideTodo(notes, home, todo.text, now), notes);
  return (
    <>
      <PageHeader
        kicker={picked ? copy.todo.words : copy.goals.nextTodo}
        title={todoTitle(todo.text)}
        sub={goal && copy.todos.toward(goal)}
        onBack={onBack}
        action={
          <>
            <Button size="sm" onClick={() => void tickTodo(ref, goal)}>
              {copy.common.done}
            </Button>
            <IconButton
              icon={DotsThreeIcon}
              label={copy.notes.options}
              onClick={() => void openTodo(ref, "menu")}
            />
          </>
        }
      />
      <PropertyList
        properties={todoProperties(todo, home, now)}
        onOpen={(id) => void openTodo(ref, PICKERS[id])}
      />
      {card && <SubjectCard card={card} heading />}
    </>
  );
}
