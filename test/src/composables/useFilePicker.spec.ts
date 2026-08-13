import { afterEach, describe, expect, it, vi } from "vitest";
import { closeFilePicker, openFilePicker, useFilePickerRequest } from "../../../src/composables/useFilePicker";

// Module-level state, deliberately: a non-component caller (useHeaderAction's attach button) has
// to be able to open the picker, and FilePickerHost is mounted once for the whole app. So each
// test clears it rather than getting a fresh module.
afterEach(() => {
  closeFilePicker();
});

describe("useFilePicker", () => {
  it("parks nothing until something asks", () => {
    expect(useFilePickerRequest().value).toBeNull();
  });

  it("parks the request so the host can render it", () => {
    const onSelect = vi.fn();
    openFilePicker({ start: "/home/kenji/Work", onSelect });
    expect(useFilePickerRequest().value).toEqual({ start: "/home/kenji/Work", onSelect });
  });

  it("carries a null start, for a caller with no directory to open at", () => {
    openFilePicker({ start: null, onSelect: vi.fn() });
    expect(useFilePickerRequest().value?.start).toBeNull();
  });

  it("hands the chosen paths to the caller that asked", () => {
    const onSelect = vi.fn();
    openFilePicker({ start: null, onSelect });
    useFilePickerRequest().value?.onSelect(["/home/kenji/Work/notes.txt"]);
    expect(onSelect).toHaveBeenCalledWith(["/home/kenji/Work/notes.txt"]);
  });

  // The picker is modal, so there is never a second one on screen to keep. A second open
  // replaces the first outright rather than queueing behind it.
  it("lets a second open supersede the first", () => {
    const first = vi.fn();
    const second = vi.fn();
    openFilePicker({ start: "/one", onSelect: first });
    openFilePicker({ start: "/two", onSelect: second });
    expect(useFilePickerRequest().value?.start).toBe("/two");
    useFilePickerRequest().value?.onSelect(["/two/x"]);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(["/two/x"]);
  });

  // Cancelling closes without calling back: the callback is how a pick is reported, so not
  // calling it IS the cancel.
  it("closes without reporting a pick", () => {
    const onSelect = vi.fn();
    openFilePicker({ start: null, onSelect });
    closeFilePicker();
    expect(useFilePickerRequest().value).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("hands every caller the same ref, so the host sees what a composable parked", () => {
    expect(useFilePickerRequest()).toBe(useFilePickerRequest());
  });
});
