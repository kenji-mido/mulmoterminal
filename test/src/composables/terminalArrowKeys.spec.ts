import { describe, expect, it } from "vitest";
import { arrowSequence, type ArrowDir } from "../../../src/composables/terminalArrowKeys";

// The one thing an on-screen arrow key has to get right. Send a normal-mode sequence to a TUI in
// application-cursor-keys mode and the key does nothing, or prints its own escape into the prompt.

describe("arrowSequence", () => {
  const dirs: ArrowDir[] = ["up", "down", "right", "left"];

  it("sends CSI sequences to a normal shell", () => {
    expect(dirs.map((d) => arrowSequence(d, false))).toEqual(["\x1b[A", "\x1b[B", "\x1b[C", "\x1b[D"]);
  });

  // DECCKM: Claude Code's own TUI, vim, less. Same final byte, SS3 introducer.
  it("sends SS3 sequences to a TUI in application-cursor-keys mode", () => {
    expect(dirs.map((d) => arrowSequence(d, true))).toEqual(["\x1bOA", "\x1bOB", "\x1bOC", "\x1bOD"]);
  });

  it("changes only the introducer between the two modes", () => {
    for (const dir of dirs) {
      const normal = arrowSequence(dir, false);
      const app = arrowSequence(dir, true);
      expect(app.slice(-1)).toBe(normal.slice(-1));
      expect(app).not.toBe(normal);
    }
  });

  it("gives each direction its own byte", () => {
    expect(new Set(dirs.map((d) => arrowSequence(d, false))).size).toBe(dirs.length);
  });
});
