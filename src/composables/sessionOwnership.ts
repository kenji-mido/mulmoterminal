// Which device holds a session, and when it hands it over.
//
// The server binds a session to ONE socket: whoever attaches last wins, and the loser is told it
// was superseded. That rule is not negotiable from here, so the client's job is to only ever
// attach when attaching is what the user meant. Split from the connection manager for the same
// reason reconnectPolicy.ts is — these are decisions whose consequences the manager's own tests
// cannot reach, because reaching them takes two browsers, a phone, and a pocket.
//
// Every rule below was written from a real report:
//   - a phone lying face-down took the session the desktop was being typed into;
//   - putting that right left the desktop holding nothing, with a screenful of terminals each
//     waiting for a tap on "Reconnect here";
//   - taking them back reached slots no view was rendering, so one of them took the session from
//     the cell in front of the user, on a single device with no second browser involved.
//
// The through-line: BEING LOOKED AT is what makes a device the one holding its sessions. Not
// having the page loaded, and not having a slot in the map.

/** A new connect while the document is hidden would TAKE the session from whoever is being
 *  looked at. Only new ones wait: a socket already open stays open, because dropping a running
 *  session when the user switches tabs is exactly what the persistent connections exist to
 *  prevent. That asymmetry lives in the caller — connect() is only reached for a new socket —
 *  which is why it is stated here rather than left implied. */
export function shouldDeferConnect({ documentHidden }: { documentHidden: boolean }): boolean {
  return documentHidden;
}

export interface SlotOwnership {
  // The slot has a host element in the DOM. A slot deliberately outlives the view that mounted
  // it — that is what makes switching pages cheap and keeps a session alive across a remount —
  // so the map holds slots that are nothing to the user. An attached element is how a slot is
  // looked at; one without is a slot for a cell that no longer exists.
  onScreen: boolean;
  // A connect that waited because the document was hidden.
  deferredConnect: boolean;
  // Another window took this session while we were away. Distinct from a dead socket: the
  // session is ALIVE, so reconnecting returns it rather than spawning a replacement.
  superseded: boolean;
}

export type OwnershipAction = "connect" | "reclaim" | "none";

/** What a slot should do when its document becomes visible again.
 *
 *  Both halves of "being looked at is what makes a device the one holding its sessions": what
 *  waited while hidden connects now, and what another window took comes back. Deliberately only
 *  on the TRANSITION to visible, so two open screens do not fight — whichever the user turned to
 *  last holds them, and nothing re-triggers until someone looks somewhere else. */
export function ownershipActionOnVisible({ onScreen, deferredConnect, superseded }: SlotOwnership): OwnershipAction {
  if (!onScreen) return "none";
  if (deferredConnect) return "connect";
  return superseded ? "reclaim" : "none";
}

/** Whether a socket closing gets to name the connection's status.
 *
 *  It does not, once something else already has. The server sends a terminal frame — exit,
 *  superseded, error — and THEN closes, so the close handler fires a moment later and used to
 *  overwrite unconditionally. That was harmless while every ending was "disconnected"; adding a
 *  status that means something different made it lossy. `superseded` survived about a
 *  millisecond, and the banner it wrote was all that was left — so the overlay and the
 *  reclaim-on-visible were both dead code for the one case they exist to handle. */
export function closeNamesStatus({ sawExit }: { sawExit: boolean }): boolean {
  return !sawExit;
}
