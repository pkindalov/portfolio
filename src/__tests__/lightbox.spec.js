import { describe, it, expect, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import Lightbox from "@/shared/components/ui/BaseLightbox.vue";

const images = ["one.jpg", "two.jpg", "three.jpg"];

afterEach(() => {
  document.body.style.overflow = "";
});

// ─── Visibility ──────────────────────────────────────────────────────────────

describe("Lightbox — visibility", () => {
  it("does not render when modelValue is false", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: false, images } });
    expect(wrapper.find(".lb-overlay").exists()).toBe(false);
  });

  it("renders when modelValue is true", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    expect(wrapper.find(".lb-overlay").exists()).toBe(true);
  });

  it("has role=dialog and aria-modal=true when open", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const overlay = wrapper.find(".lb-overlay");
    expect(overlay.attributes("role")).toBe("dialog");
    expect(overlay.attributes("aria-modal")).toBe("true");
  });

  it("emits opened when mounted while visible", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    expect(wrapper.emitted("opened")).toBeTruthy();
  });
});

// ─── Close ───────────────────────────────────────────────────────────────────

describe("Lightbox — close", () => {
  it("emits update:modelValue false when close button clicked", async () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    await wrapper.find("button.lb-close").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
  });

  it("hides the overlay after close button click", async () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    await wrapper.find("button.lb-close").trigger("click");
    expect(wrapper.find(".lb-overlay").exists()).toBe(false);
  });

  it("closes on Escape key", async () => {
    const wrapper = mount(Lightbox, { attachTo: document.body, props: { modelValue: true, images } });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toEqual([[false]]);
    wrapper.unmount();
  });

  it("Escape key is a no-op when not visible", async () => {
    const wrapper = mount(Lightbox, { attachTo: document.body, props: { modelValue: false, images } });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toBeFalsy();
    wrapper.unmount();
  });
});

// ─── Navigation ──────────────────────────────────────────────────────────────

describe("Lightbox — navigation", () => {
  it("shows counter 1 / N at startIndex 0", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    expect(wrapper.find(".counter").text()).toBe("1 / 3");
  });

  it("respects startIndex prop", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images, startIndex: 1 } });
    expect(wrapper.find(".counter").text()).toBe("2 / 3");
  });

  it("next button advances to image 2", async () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const navBtns = wrapper.findAll("button.nav");
    await navBtns[1].trigger("click"); // next
    expect(wrapper.find(".counter").text()).toBe("2 / 3");
  });

  it("prev button wraps around to last image", async () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const navBtns = wrapper.findAll("button.nav");
    await navBtns[0].trigger("click"); // prev from index 0 → wraps to last
    expect(wrapper.find(".counter").text()).toBe("3 / 3");
  });

  it("ArrowRight advances image via keyboard", async () => {
    const wrapper = mount(Lightbox, { attachTo: document.body, props: { modelValue: true, images } });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(wrapper.find(".counter").text()).toBe("2 / 3");
    wrapper.unmount();
  });

  it("ArrowLeft goes back via keyboard", async () => {
    const wrapper = mount(Lightbox, { attachTo: document.body, props: { modelValue: true, images } });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    await nextTick();
    expect(wrapper.find(".counter").text()).toBe("3 / 3");
    wrapper.unmount();
  });

  it("nav buttons are disabled with a single image", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images: ["only.jpg"] } });
    const navBtns = wrapper.findAll("button.nav");
    expect(navBtns[0].element.disabled).toBe(true);
    expect(navBtns[1].element.disabled).toBe(true);
  });

  it("nav buttons are enabled with multiple images", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const navBtns = wrapper.findAll("button.nav");
    expect(navBtns[0].element.disabled).toBe(false);
    expect(navBtns[1].element.disabled).toBe(false);
  });
});

// ─── Zoom controls ───────────────────────────────────────────────────────────

describe("Lightbox — zoom controls", () => {
  it("renders zoom-out, zoom-in, and reset buttons", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const labels = wrapper.findAll("button.zoom").map((b) => b.text());
    expect(labels).toContain("−");
    expect(labels).toContain("+");
    expect(labels).toContain("Reset");
  });

  it("zoom-out button is disabled at default scale (1)", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const zoomOut = wrapper.findAll("button.zoom").find((b) => b.text() === "−");
    expect(zoomOut.element.disabled).toBe(true);
  });

  it("reset button is disabled at default scale", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const reset = wrapper.findAll("button.zoom").find((b) => b.text() === "Reset");
    expect(reset.element.disabled).toBe(true);
  });

  it("zoom-in button is enabled at default scale", () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images } });
    const zoomIn = wrapper.findAll("button.zoom").find((b) => b.text() === "+");
    expect(zoomIn.element.disabled).toBe(false);
  });
});

// ─── Body scroll ─────────────────────────────────────────────────────────────

describe("Lightbox — body scroll", () => {
  it("locks body scroll when opened", () => {
    mount(Lightbox, { props: { modelValue: true, images } });
    expect(document.body.classList.contains("no-scroll")).toBe(true);
  });
});

// ─── Next wrap ───────────────────────────────────────────────────────────────

describe("Lightbox — next wraps", () => {
  it("next button wraps from the last image back to the first", async () => {
    const wrapper = mount(Lightbox, { props: { modelValue: true, images, startIndex: 2 } });
    const navBtns = wrapper.findAll("button.nav");
    await navBtns[1].trigger("click"); // next from index 2 → wraps to 0
    expect(wrapper.find(".counter").text()).toBe("1 / 3");
  });
});
