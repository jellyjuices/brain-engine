import { vi } from "vitest";

export class FakeCamera {
  refusal: string | null = null;
  looks = 0;
  private live = 0;
  private rows: boolean[][] = [[false]];

  constructor() {
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: this.open },
      configurable: true,
    });
    for (const size of ["videoWidth", "videoHeight"])
      Object.defineProperty(HTMLVideoElement.prototype, size, {
        get: () => this.side(),
        configurable: true,
      });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: () => {},
      getImageData: () => this.frame(),
    } as never);
  }

  sees(rows: boolean[][]) {
    this.rows = rows;
  }

  isOn() {
    return this.live > 0;
  }

  restore() {
    Reflect.deleteProperty(navigator, "mediaDevices");
    Reflect.deleteProperty(HTMLVideoElement.prototype, "videoWidth");
    Reflect.deleteProperty(HTMLVideoElement.prototype, "videoHeight");
  }

  private side() {
    return this.rows.length;
  }

  private frame() {
    this.looks += 1;
    const data = new Uint8ClampedArray(
      this.rows.flatMap((row) =>
        row.flatMap((ink) => (ink ? [0, 0, 0, 255] : [255, 255, 255, 255])),
      ),
    );
    return { width: this.side(), height: this.side(), data };
  }

  private open = async () => {
    if (this.refusal) throw new DOMException("No", this.refusal);
    this.live += 1;
    const track = { stop: vi.fn(() => (this.live -= 1)) };
    return Object.assign(new MediaStream(), { getTracks: () => [track] });
  };
}
