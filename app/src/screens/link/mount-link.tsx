import { createRoot } from "react-dom/client";
import { linkStep, subscribeLink } from "@/lib/lock/link-state.ts";

async function drawLink() {
  const { LinkScreen } = await import("./link-screen.tsx");
  const host = document.createElement("div");
  document.body.append(host);
  createRoot(host).render(<LinkScreen />);
}

export function mountLink() {
  let isDrawn = false;
  function draw() {
    const step = linkStep();
    if (isDrawn || !step || step.at === "asking") return;
    isDrawn = true;
    void drawLink();
  }
  subscribeLink(draw);
  draw();
}
