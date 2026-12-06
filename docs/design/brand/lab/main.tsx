import "@/styles/global.css";
import "./lab.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { trackViewport } from "@/lib/platform/viewport.ts";
import { KINDS, Screen } from "./screen.tsx";
import { LOOKS, applyVars, dialsOf, lookVars, type Dials } from "./looks.ts";
import { CORNER_STEPS, SOFTNESS, SOFT_STEPS, clipPath, kindRecipe, type ShapeSet } from "./shape-gen.ts";

const params = new URLSearchParams(location.search);
const host = document.getElementById("root");

if (params.get("view") === "screen") {
  trackViewport();
  document.documentElement.classList.add("lab-is-screen");
  const look = LOOKS.find((l) => l.id === params.get("look")) ?? LOOKS[0];
  if (look.id !== "seafoam") applyVars(document.documentElement, lookVars(dialsOf(look)));
  window.addEventListener("message", (e) => {
    if (e.data?.dials) applyVars(document.documentElement, lookVars(e.data.dials as Dials));
  });
  if (host) createRoot(host).render(<Screen name="To-dos" />);
} else if (host) {
  createRoot(host).render(<Lab />);
}

const SETS: { id: ShapeSet; name: string; note: string }[] = [
  { id: "today", name: "Today's set", note: "The shapes the app uses now, one per kind." },
  { id: "polygons", name: "Counted corners", note: "Each kind gets a plain figure: a box for a to-do, a house for a place, a page for a file." },
  { id: "stars", name: "Stars", note: "One family. Kinds differ by how many points they have, from 3 to 16." },
];
const LEVELS = Object.entries(SOFTNESS) as [keyof typeof SOFTNESS, number][];
const ALL = [{ shape: "add", icon: undefined, title: "Add" }, ...KINDS];

function Cell({ set, kind, radius, primary }: { set: ShapeSet; kind: string; radius: number | null; primary?: boolean }) {
  const k = ALL.find((x) => x.shape === kind);
  const style = radius === null ? undefined : ({ [`--shape-${kindToToday(kind)}`]: clipPath(kindRecipe(set, kind), radius) } as React.CSSProperties);
  return (
    <span className="lab-cell" style={style}>
      <KindIcon name={kind as never} icon={k?.icon} size="lg" variant={primary ? "primary" : "default"} />
    </span>
  );
}

const TODAY_NAME: Record<string, string> = {
  add: "cookie", todo: "scallop", journal: "blossom", person: "egg", place: "clover",
  thing: "puff", file: "hexagon", intake: "flower", other: "circle",
};
const kindToToday = (k: string) => TODAY_NAME[k];

function Lab() {
  const [set, setSet] = useState<ShapeSet>("today");
  const [softStep, setSoftStep] = useState(4);
  const soft = SOFT_STEPS[softStep];
  const [mix, setMix] = useState<Dials>({ hue: 165, chroma: 1, neutralHue: 190, shapes: "today", softness: SOFT_STEPS[4], radius: 1 });

  const sendMix = (next: Dials) => {
    setMix(next);
    const frame = document.getElementById("mixFrame") as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage({ dials: next }, "*");
  };

  return (
    <div className="lab">
      <header className="lab-hero">
        <p className="lab-kicker">Brain · looks lab · 2026-12-06</p>
        <h1>Same app. Other dials.</h1>
        <p className="lab-lede">Every screen here is built from the real parts in <code>app/src</code>. A look only changes the accent, the grey tint, the corners, the display font and the shapes. Layout, body text, sizes and words stay as they are.</p>
      </header>

      <section className="lab-section">
        <h2>Shapes have a softness</h2>
        <p className="lab-note">Today each kind has one fixed shape. Here every shape is built from its corners, so one dial makes the whole set harder or softer. Three sets give the kinds different families of shape.</p>
        <div className="lab-pills" role="group" aria-label="Shape set">
          {SETS.map((s) => (
            <button key={s.id} type="button" className={s.id === set ? "is-on" : ""} onClick={() => setSet(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <p className="lab-note">{SETS.find((s) => s.id === set)?.note}</p>
        <div className="lab-grid" style={{ gridTemplateColumns: `8rem repeat(${LEVELS.length + (set === "today" ? 1 : 0)}, 1fr)` }}>
          <span />
          {set === "today" && <span className="lab-col">Today, as built</span>}
          {LEVELS.map(([name, r]) => (
            <span key={name} className="lab-col">
              {name} · {r}
            </span>
          ))}
          {ALL.map((k) => (
            <Row key={k.shape} label={k.title}>
              {set === "today" && <Cell set={set} kind={k.shape} radius={null} primary={k.shape === "add"} />}
              {LEVELS.map(([name, r]) => (
                <Cell key={name} set={set} kind={k.shape} radius={r} primary={k.shape === "add"} />
              ))}
            </Row>
          ))}
        </div>

        <h3>Any softness, all three sets</h3>
        <label className="lab-slider">
          <span>
            Softness {softStep} of 10 · {soft}
          </span>
          <input type="range" min={0} max={10} step={1} value={softStep} onChange={(e) => setSoftStep(+e.target.value)} />
        </label>
        <div className="lab-grid" style={{ gridTemplateColumns: `8rem repeat(${ALL.length}, 1fr)` }}>
          <span />
          {ALL.map((k) => (
            <span key={k.shape} className="lab-col">
              {k.title}
            </span>
          ))}
          {SETS.map((s) => (
            <Row key={s.id} label={s.name}>
              {ALL.map((k) => (
                <Cell key={k.shape} set={s.id} kind={k.shape} radius={soft} primary={k.shape === "add"} />
              ))}
            </Row>
          ))}
        </div>
      </section>

      <section className="lab-section">
        <h2>Five looks on the real To-dos screen</h2>
        <p className="lab-note">Each look is named for a place people kept notes before they had a brain. The first one is the app today.</p>
        <div className="lab-looks">
          {LOOKS.map((l) => (
            <figure key={l.id} className="lab-look">
              <div className="lab-frame">
                <iframe title={l.name} src={`?view=screen&look=${l.id}`} />
              </div>
              <figcaption>
                <strong>{l.name}</strong>
                <span>{l.why}</span>
                <code>
                  {l.shapes} · {l.softness} · corners {l.radius}
                  {l.accent ? ` · hue ${l.accent.hue}` : ""}
                </code>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="lab-section">
        <h2>Mix one</h2>
        <div className="lab-mix">
          <div className="lab-controls">
            <Slider label="Accent hue" min={0} max={359} step={1} value={mix.hue ?? 165} on={(v) => sendMix({ ...mix, hue: v })} />
            <Slider label="Accent strength" min={0.3} max={1.6} step={0.05} value={mix.chroma ?? 1} on={(v) => sendMix({ ...mix, chroma: v })} />
            <Slider label="Grey tint hue" min={0} max={359} step={1} value={mix.neutralHue ?? 190} on={(v) => sendMix({ ...mix, neutralHue: v })} />
            <Slider label={`Corners ${CORNER_STEPS.indexOf(mix.radius)} of 5 ·`} min={0} max={5} step={1} value={mix.radius} shown={CORNER_STEPS.indexOf(mix.radius)} on={(v) => sendMix({ ...mix, radius: CORNER_STEPS[v] })} />
            <Slider label={`Shape softness ${SOFT_STEPS.indexOf(mix.softness)} of 10 ·`} min={0} max={10} step={1} value={mix.softness} shown={SOFT_STEPS.indexOf(mix.softness)} on={(v) => sendMix({ ...mix, softness: SOFT_STEPS[v] })} />
            <div className="lab-pills" role="group" aria-label="Shape set">
              {SETS.map((s) => (
                <button key={s.id} type="button" className={s.id === mix.shapes ? "is-on" : ""} onClick={() => sendMix({ ...mix, shapes: s.id })}>
                  {s.name}
                </button>
              ))}
            </div>
            <pre className="lab-pack">{JSON.stringify(mix, null, 2)}</pre>
          </div>
          <iframe id="mixFrame" className="lab-mix-frame" title="Mixed look" src="?view=screen" onLoad={() => sendMix(mix)} />
        </div>
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="lab-row-label">{label}</span>
      {children}
    </>
  );
}

function Slider({ label, min, max, step, value, shown, on }: { label: string; min: number; max: number; step: number; value: number; shown?: number; on: (v: number) => void }) {
  return (
    <label className="lab-slider">
      <span>
        {label} {value}
      </span>
      <input type="range" min={min} max={max} step={step} value={shown ?? value} onChange={(e) => on(+e.target.value)} />
    </label>
  );
}
