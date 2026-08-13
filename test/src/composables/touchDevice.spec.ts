import { afterEach, describe, expect, it, vi } from "vitest";
import { isTouchDevice } from "../../../src/composables/touchDevice";

// `matchMedia` is not implemented in jsdom, so every case installs its own. `answers` names the
// queries that should match; anything else reports false.
function stubMatchMedia(...answers: string[]): void {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: answers.includes(query) }));
}

function stubTouchPoints(points: number): void {
  Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, get: () => points });
}

afterEach(() => {
  vi.unstubAllGlobals();
  stubTouchPoints(0);
});

describe("isTouchDevice", () => {
  it("is false on a desktop with a fine pointer and no touch", () => {
    stubMatchMedia();
    stubTouchPoints(0);
    expect(isTouchDevice()).toBe(false);
  });

  it("is true when the primary pointer is coarse", () => {
    stubMatchMedia("(pointer: coarse)");
    stubTouchPoints(0);
    expect(isTouchDevice()).toBe(true);
  });

  // A laptop with a touchscreen reports a fine PRIMARY pointer and a coarse one available. The
  // on-screen aids are worth offering there too, so `any-pointer` counts.
  it("is true when a coarse pointer is merely available", () => {
    stubMatchMedia("(any-pointer: coarse)");
    stubTouchPoints(0);
    expect(isTouchDevice()).toBe(true);
  });

  // Why this is not a `pointer: coarse` check alone: a mobile browser in desktop mode, and a few
  // that simply report oddly, answer false to both queries while still being a phone.
  it("is true when the device reports touch points despite a fine pointer", () => {
    stubMatchMedia();
    stubTouchPoints(5);
    expect(isTouchDevice()).toBe(true);
  });
});
