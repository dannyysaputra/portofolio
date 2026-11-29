import { afterEach, describe, expect, it, vi } from "vitest";
import { canRender3D } from "./can-render-3d";

type Nav = { hardwareConcurrency?: number; deviceMemory?: number; connection?: { saveData?: boolean } };

function stub(nav: Nav, getContext: (kind: string) => unknown) {
  vi.stubGlobal("navigator", nav);
  vi.stubGlobal("document", { createElement: () => ({ getContext }) });
}

const webgl = () => ({ getExtension: () => null });

afterEach(() => vi.unstubAllGlobals());

describe("canRender3D", () => {
  it("is true on a capable device with WebGL", () => {
    stub({ hardwareConcurrency: 8, deviceMemory: 8 }, webgl);
    expect(canRender3D()).toBe(true);
  });

  it("is true when the browser does not report cores or memory", () => {
    stub({}, webgl);
    expect(canRender3D()).toBe(true);
  });

  it("is false when the visitor asked to save data", () => {
    stub({ hardwareConcurrency: 8, connection: { saveData: true } }, webgl);
    expect(canRender3D()).toBe(false);
  });

  it("is false with 2 or fewer cores", () => {
    stub({ hardwareConcurrency: 2 }, webgl);
    expect(canRender3D()).toBe(false);
  });

  it("is false with 2 GB or less memory", () => {
    stub({ hardwareConcurrency: 8, deviceMemory: 2 }, webgl);
    expect(canRender3D()).toBe(false);
  });

  it("is false when WebGL is missing", () => {
    stub({ hardwareConcurrency: 8 }, () => null);
    expect(canRender3D()).toBe(false);
  });

  it("is false when creating the context throws", () => {
    stub({ hardwareConcurrency: 8 }, () => {
      throw new Error("blocked");
    });
    expect(canRender3D()).toBe(false);
  });

  it("falls back to webgl when webgl2 is missing, and releases the test context", () => {
    const loseContext = vi.fn();
    stub({ hardwareConcurrency: 8 }, (kind) =>
      kind === "webgl" ? { getExtension: () => ({ loseContext }) } : null,
    );
    expect(canRender3D()).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});
