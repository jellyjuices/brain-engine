import { render } from "@testing-library/react";
import { startRouter } from "@/lib/platform/router.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import type { ShellLayout } from "@/shell/use-shell-layout.ts";
import { stubLayout } from "../../shell/shell-setup.tsx";

export function renderSettings(path: string, layout: ShellLayout = "phone") {
  stubLayout(layout);
  history.replaceState(null, "", path);
  startRouter();
  return render(<ScreenHost />);
}
