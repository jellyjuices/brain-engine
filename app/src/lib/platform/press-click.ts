const CLICK_WAIT_MS = 350;

export function swallowPressClick() {
  const guard = new AbortController();
  const options = { capture: true, signal: guard.signal };

  function stop() {
    guard.abort();
  }

  function onClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    stop();
  }

  window.addEventListener("click", onClick, options);
  window.addEventListener("pointerup", () => setTimeout(stop, CLICK_WAIT_MS), options);
  window.addEventListener("pointercancel", stop, options);
  window.addEventListener("pointerdown", stop, options);
  window.addEventListener("keydown", stop, options);
}
