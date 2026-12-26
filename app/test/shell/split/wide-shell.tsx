import { act, render } from "@testing-library/react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { HOME, startRouter } from "@/lib/platform/router.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";

export const TWO_PARTS = 80;
export const ONE_PART = 60;
export const SMALL = 24;

const PX_PER_REM = 16;

interface Sized {
  happyDOM: { setViewport: (size: { width: number }) => void };
}

export function resizeTo(rem: number) {
  act(() => (window as unknown as Sized).happyDOM.setViewport({ width: rem * PX_PER_REM }));
}

export function openApp(rem: number, path = HOME) {
  resizeTo(rem);
  history.replaceState(null, "", path);
  startRouter();
  return render(
    <>
      <ShellFrame>
        <ScreenHost />
      </ShellFrame>
      <Toasts />
    </>,
  );
}

export async function pressBack() {
  await act(async () => {
    const popped = new Promise((resolve) => addEventListener("popstate", resolve, { once: true }));
    history.back();
    await popped;
  });
}
