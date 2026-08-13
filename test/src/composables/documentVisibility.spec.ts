import { afterEach, describe, expect, it, vi } from "vitest";
import { documentHidden, whenDocumentVisible } from "../../../src/composables/documentVisibility";

// jsdom's `document.hidden` is a getter with no setter, so it is redefined per test and put back
// afterwards — leaving it stubbed would make every later spec think the tab was in a pocket.
function setHidden(hidden: boolean): void {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
}

// Unstub FIRST: the no-document cases replace the global outright, and redefining `hidden` on
// `undefined` throws — which would fail every test that merely ran after one of them.
afterEach(() => {
  vi.unstubAllGlobals();
  setHidden(false);
});

describe("documentHidden", () => {
  it("is false while the document is being looked at", () => {
    setHidden(false);
    expect(documentHidden()).toBe(false);
  });

  it("is true while the document is hidden", () => {
    setHidden(true);
    expect(documentHidden()).toBe(true);
  });

  // The connection layer imports this module from code that also runs under the node test
  // environment, where there is no `document` at all. Answering "not hidden" is the safe side:
  // it means the guard never suppresses a connect that has no browser to speak for it.
  it("answers false when there is no document at all", () => {
    vi.stubGlobal("document", undefined);
    expect(documentHidden()).toBe(false);
  });
});

describe("whenDocumentVisible", () => {
  it("runs the handler on the transition to visible", () => {
    const handler = vi.fn();
    whenDocumentVisible(handler);
    setHidden(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(handler).toHaveBeenCalledTimes(1);
  });

  // Both directions fire the same event. Running on the way OUT would hand the sessions to a
  // device the user just turned away from.
  it("stays quiet on the transition to hidden", () => {
    const handler = vi.fn();
    whenDocumentVisible(handler);
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(handler).not.toHaveBeenCalled();
  });

  it("does nothing when there is no document to listen to", () => {
    vi.stubGlobal("document", undefined);
    expect(() => whenDocumentVisible(vi.fn())).not.toThrow();
  });
});
