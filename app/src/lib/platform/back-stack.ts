interface Layer {
  close: () => void;
  leave: () => boolean;
  released: boolean;
}

const layers: Layer[] = [];
const waiting: (() => void)[] = [];
let skips = 0;

function settle() {
  waiting.splice(0).forEach(whenSettled);
}

function popEntries(count: number) {
  if (count === 0) return;
  skips += 1;
  history.go(-count);
}

function releasedOnTop(): number {
  let count = 0;
  while (layers.at(-1)?.released) {
    layers.pop();
    count += 1;
  }
  return count;
}

function pushEntry() {
  history.pushState({ ...(history.state as object | null), layer: true }, "");
}

export function openLayer(close: () => void, leave?: () => boolean): () => void {
  function closeAndGo() {
    close();
    return true;
  }
  const layer: Layer = { close, leave: leave ?? closeAndGo, released: false };
  pushEntry();
  layers.push(layer);
  return function release() {
    if (layer.released || !layers.includes(layer)) return;
    layer.released = true;
    whenSettled(() => popEntries(releasedOnTop()));
  };
}

export function moveUnderLayers(move: () => void) {
  whenSettled(() => {
    const open = layers.length;
    popEntries(open);
    whenSettled(() => {
      move();
      for (let i = 0; i < open; i += 1) pushEntry();
    });
  });
}

function leaveLayer(layer: Layer): boolean {
  if (!layer.released) layer.released = layer.leave();
  return layer.released;
}

export function closeAllLayers(): boolean {
  const allClosed = [...layers].reverse().every(leaveLayer);
  whenSettled(() => popEntries(releasedOnTop()));
  return allClosed;
}

export function isLayerEntry(): boolean {
  return (history.state as { layer?: unknown } | null)?.layer === true;
}

export function skipLayerEntry() {
  skips += 1;
  history.back();
}

export function takePop(): boolean {
  if (skips > 0) {
    skips -= 1;
    if (skips === 0) settle();
    return true;
  }
  const top = layers.pop();
  if (!top) return false;
  top.close();
  popEntries(releasedOnTop());
  return true;
}

export function whenSettled(run: () => void) {
  if (skips > 0) waiting.push(run);
  else run();
}

export function resetLayers() {
  layers.length = 0;
  waiting.length = 0;
  skips = 0;
}
