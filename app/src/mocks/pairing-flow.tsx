import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { NewDevice } from "./devices-data.ts";
import { PairingCodeStep } from "./pairing-code-step.tsx";
import { WORKING_CODE } from "./pairing-data.ts";
import { PairingForm } from "./pairing-form.tsx";
import { PairingOpened } from "./pairing-opened.tsx";
import { PairingPage } from "./pairing-page.tsx";
import { PairingScan } from "./pairing-scan.tsx";
import { PairingState, type PairingStateProps } from "./pairing-state.tsx";
import { PairingWays } from "./pairing-ways.tsx";
import { LINK_PROBLEMS, LINK_WORDS, type LinkScene } from "./pairing-words.ts";
import type { CodeProblem } from "./use-pairing-code.ts";
import { usePairingFlow, type PairingFlowState, type PairingView } from "./use-pairing-flow.ts";

const TITLES: Partial<Record<PairingView, string>> = {
  scan: LINK_WORDS.scanTitle,
  code: LINK_WORDS.codeTitle,
  name: LINK_WORDS.nameTitle,
  done: LINK_WORDS.brain,
};

function stateOf(flow: PairingFlowState, deleted: boolean): PairingStateProps {
  const { view, laptop, link, go, retry } = flow;
  switch (view) {
    case "checking":
      return { drawing: { pose: "close", mood: "hope", laptop }, title: LINK_WORDS.checking };
    case "done":
      return {
        drawing: { pose: "joined", mood: "happy", laptop },
        title: LINK_WORDS.doneTitle(flow.name),
        action: <Button onClick={() => go("open")}>{LINK_WORDS.open}</Button>,
      };
    case "error":
      return {
        drawing: { pose: "apart", mood: "sad", laptop },
        failed: true,
        offline: link.state === "offline",
        ...LINK_PROBLEMS[link.state as CodeProblem],
        action: (
          <Button icon={ArrowClockwiseIcon} onClick={retry}>
            {copy.states.tryAgain}
          </Button>
        ),
      };
    default:
      return {
        drawing: { pose: "apart", mood: deleted ? "sad" : "hope", laptop },
        title: deleted ? LINK_WORDS.goneTitle : LINK_WORDS.where,
        body: deleted ? LINK_WORDS.goneBody : undefined,
        action: <PairingWays onPick={go} />,
      };
  }
}

export interface PairingFlowProps {
  scene: LinkScene;
  code?: string;
  phoneName?: string;
  onLinked?: (device: NewDevice) => void;
}

export function PairingFlow({
  scene,
  code = WORKING_CODE,
  phoneName = "iPhone",
  onLinked,
}: PairingFlowProps) {
  const flow = usePairingFlow({ scene, accepted: code, phoneName, onLinked });
  const { view, laptop, name, link, go, finish } = flow;
  const hasCamera = scene !== "noCamera";
  const hasBack = view === "code" || (view === "scan" && !hasCamera);

  function goStart() {
    go("start");
  }

  function body() {
    if (view === "code") return <PairingCodeStep link={link} />;
    if (view === "name") return <PairingForm suggested={name} onLinked={finish} />;
    if (view !== "scan") return <PairingState {...stateOf(flow, scene === "deleted")} />;
    return (
      <PairingScan
        allowed={hasCamera}
        code={code}
        onScan={() => link.send(code)}
        onCode={() => go("code")}
        onCancel={goStart}
      />
    );
  }

  if (view === "open") return <PairingOpened laptop={laptop} />;
  return (
    <PairingPage
      view={view}
      title={TITLES[view] ?? LINK_WORDS.link}
      onBack={hasBack ? goStart : undefined}
    >
      {body()}
    </PairingPage>
  );
}
