import { back, HOME } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { OpenDated } from "./open-dated.tsx";
import { OpenTodo, type OpenTodoProps } from "./open-todo.tsx";

export function OpenRow({ todo, now, picked }: Omit<OpenTodoProps, "onBack">) {
  const { split } = useDesktopLayout();
  const onBack = split ? undefined : () => back(HOME);
  if (todo.kind) return <OpenDated todo={todo} onBack={onBack} />;
  return <OpenTodo todo={todo} now={now} picked={picked} onBack={onBack} />;
}
