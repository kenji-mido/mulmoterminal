import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Touch detection is only the DEFAULT. The module reads localStorage once, at import, so every
// case re-imports it against a freshly arranged environment rather than sharing one singleton.
const device = vi.hoisted(() => ({ touch: false }));
vi.mock("../../../src/composables/touchDevice", () => ({ isTouchDevice: () => device.touch }));

async function loadWith({ stored, touch }: { stored: string | null; touch: boolean }) {
  localStorage.clear();
  if (stored !== null) localStorage.setItem("mobileKeys", stored);
  device.touch = touch;
  vi.resetModules();
  const { useMobileKeys } = await import("../../../src/composables/useMobileKeys");
  return useMobileKeys();
}

beforeEach(() => {
  localStorage.clear();
  device.touch = false;
});

describe("useMobileKeys", () => {
  it("shows the key bar on a touch device by default", async () => {
    expect((await loadWith({ stored: null, touch: true })).value).toBe(true);
  });

  it("stays out of the way on a desktop by default", async () => {
    expect((await loadWith({ stored: null, touch: false })).value).toBe(false);
  });

  // The reason the choice is stored at all: detection misreads some mobile browsers, so the user
  // summons the bar from the header toggle — and that has to outrank what detection thinks.
  it("lets a stored choice beat the detection that got it wrong", async () => {
    expect((await loadWith({ stored: "1", touch: false })).value).toBe(true);
    expect((await loadWith({ stored: "0", touch: true })).value).toBe(false);
  });

  it("remembers a change, so it survives a reload", async () => {
    const enabled = await loadWith({ stored: null, touch: false });
    enabled.value = true;
    await nextTick();
    expect(localStorage.getItem("mobileKeys")).toBe("1");

    enabled.value = false;
    await nextTick();
    expect(localStorage.getItem("mobileKeys")).toBe("0");
  });

  it("hands every caller the same app-wide flag", async () => {
    const enabled = await loadWith({ stored: null, touch: false });
    const { useMobileKeys } = await import("../../../src/composables/useMobileKeys");
    expect(useMobileKeys()).toBe(enabled);
  });
});
