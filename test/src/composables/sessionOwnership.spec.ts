import { describe, expect, it } from "vitest";
import { closeNamesStatus, ownershipActionOnVisible, shouldDeferConnect } from "../../../src/composables/sessionOwnership";

// The ownership rules the connection manager follows, tested where they can be reached: with two
// browsers, a phone in a pocket and a slot nothing is rendering all expressed as three booleans.

describe("shouldDeferConnect", () => {
  it("makes a hidden document wait instead of taking the session", () => {
    expect(shouldDeferConnect({ documentHidden: true })).toBe(true);
  });

  it("lets a document being looked at connect", () => {
    expect(shouldDeferConnect({ documentHidden: false })).toBe(false);
  });
});

describe("ownershipActionOnVisible", () => {
  const slot = (over: Partial<Parameters<typeof ownershipActionOnVisible>[0]> = {}) =>
    ownershipActionOnVisible({ onScreen: true, deferredConnect: false, superseded: false, ...over });

  it("makes the connect that waited while the document was hidden", () => {
    expect(slot({ deferredConnect: true })).toBe("connect");
  });

  it("takes back a session another window took while we were away", () => {
    expect(slot({ superseded: true })).toBe("reclaim");
  });

  it("leaves a connected slot alone", () => {
    expect(slot()).toBe("none");
  });

  // The regression that made a phone detach its own shell with no second device involved: the
  // reclaim walked every slot in the map, and the map holds slots no view is rendering.
  it("does nothing for a slot no view is rendering, whatever it wants", () => {
    expect(slot({ onScreen: false, superseded: true })).toBe("none");
    expect(slot({ onScreen: false, deferredConnect: true })).toBe("none");
  });

  // A deferred connect is a slot that never got a socket; superseded is one that lost the socket
  // it had. If both are somehow set, connecting is the one that yields a live terminal.
  it("prefers the deferred connect when a slot is both", () => {
    expect(slot({ deferredConnect: true, superseded: true })).toBe("connect");
  });
});

describe("closeNamesStatus", () => {
  it("lets an unexplained drop say it is disconnected", () => {
    expect(closeNamesStatus({ sawExit: false })).toBe(true);
  });

  // The close that arrives a moment after `superseded` must not overwrite it — that erased the
  // one distinction the overlay and the reclaim both act on.
  it("stays quiet once a terminal frame has named the ending", () => {
    expect(closeNamesStatus({ sawExit: true })).toBe(false);
  });
});
