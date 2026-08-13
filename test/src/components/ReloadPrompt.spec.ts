import { mount } from "@vue/test-utils";
import { ref } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The staleness decision belongs to useBuildFreshness (and is tested there); this is only about
// what the banner does with the answer.
const stale = ref(false);
vi.mock("../../../src/composables/useBuildFreshness", () => ({ useBuildFreshness: () => ({ stale }) }));

import ReloadPrompt from "../../../src/components/ReloadPrompt.vue";

beforeEach(() => {
  stale.value = false;
});

describe("ReloadPrompt", () => {
  it("says nothing while this tab is running the build the server serves", () => {
    const w = mount(ReloadPrompt);
    expect(w.find('[data-testid="reload-prompt"]').exists()).toBe(false);
  });

  it("shows the notice once the server has been rebuilt under this tab", () => {
    stale.value = true;
    const w = mount(ReloadPrompt);
    expect(w.find('[data-testid="reload-prompt"]').exists()).toBe(true);
  });

  // Reloading is the user's call — a tab that reloads itself takes a half-typed prompt with it —
  // so the banner offers a button and does nothing on its own.
  it("reloads the page only when the button is pressed", async () => {
    const reload = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, reload } as unknown as Location);
    stale.value = true;
    const w = mount(ReloadPrompt);
    expect(reload).not.toHaveBeenCalled();
    await w.find('[data-testid="reload-now"]').trigger("click");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  // An out-of-date tab misbehaves in ways that read as bugs in the app, so there is deliberately
  // no way to dismiss the notice short of acting on it.
  it("offers no way to dismiss it", () => {
    stale.value = true;
    const w = mount(ReloadPrompt);
    const buttons = w.findAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.attributes("data-testid")).toBe("reload-now");
  });
});
