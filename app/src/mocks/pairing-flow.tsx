import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { CodeProblem, LinkFailure } from "@/lib/flows/link/link-flow.ts";
import { LinkCodeStep } from "@/screens/link/link-code-step.tsx";
import { LinkNameForm } from "@/screens/link/link-name-form.tsx";
import { LinkPage } from "@/screens/link/link-page.tsx";
import { LinkState, type LinkStateProps } from "@/screens/link/link-state.tsx";
import type { NewDevice } from "./devices-data.ts";
import { WORKING_CODE } from "./pairing-data.ts";
import { PairingOpened } from "./pairing-opened.tsx";
import { PairingScan } from "./pairing-scan.tsx";
import { PairingWays } from "./pairing-ways.tsx";
import { LINK_WORDS, WRONG_PASSWORD, type LinkScene } from "./pairing-words.ts";
import { usePairingFlow, type PairingFlowState, type PairingView } from "./use-pairing-flow.ts";

const ANSWER_MS = 900;

const TITLES: Partial<Record<PairingView, string>> = {
  scan: LINK_WORDS.scanTitle,
  code: LINK_WORDS.codeTitle,
  name: LINK_WORDS.nameTitle,
  done: LINK_WORDS.brain,
};

function passwordAnswer(password: string): Promise<LinkFailure | null> {
  const failure = password === WRONG_PASSWORD ? { message: copy.lock.wrong, wrong: true } : null;
  return new Promise((resolve) => setTimeout(() => resolve(failure), ANSWER_MS));
}

function stateOf(flow: PairingFlowState, deleted: boolean): LinkStateProps {
  const { view, laptop, link, go, retry } = flow;
  switch (view) {
    case "checking":
      return { drawing: { pose: "close", mood: "hope", laptop }, title: LINK_WORDS.checking };
    case "done":
      return {
        drawing: { pose: "joined", mood: "happy", laptop },
        title: LINK_WORDS.doneTitle(flow.name),
        action: <Button onClick={() => go("open")}>{LINK_WORDS.open(LINK_WORDS.brain)}</Button>,
      };
    case "error":
      return {
        drawing: { pose: "apart", mood: "sad", laptop },
        failed: true,
        offline: link.state === "offline",
        ...LINK_WORDS.problems[link.state as CodeProblem],
        action: (
          <Button icon={ArrowClockwiseIcon} onClick={retry}>
            {copy.common.tryAgain}
          </Button>
        ),
      };
    default:
      return {
        drawing: { pose: "apart", mood: deleted ? "sad" : "hope", laptop },
        ...(deleted ? LINK_WORDS.gone : LINK_WORDS.start),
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

  async function answer(typed: string, password: string) {
    const failure = await passwordAnswer(password);
    if (!failure) finish(typed);
    return failure;
  }

  function body() {
    if (view === "code")
      return (
        <LinkCodeStep code={link.code} checking={link.state === "checking"} onType={link.type} />
      );
    if (view === "name") return <LinkNameForm suggested={name} onLink={answer} />;
    if (view !== "scan") return <LinkState {...stateOf(flow, scene === "deleted")} />;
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
    <LinkPage
      view={view}
      title={TITLES[view] ?? LINK_WORDS.link}
      onBack={hasBack ? goStart : undefined}
    >
      {body()}
    </LinkPage>
  );
}
