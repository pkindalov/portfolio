import { describe, it, expect, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import Carousel from "@/shared/components/ui/Carousel.vue";

const multi = { title: "Project", images: ["a.jpg", "b.jpg", "c.jpg"], alt: "Alt" };
const single = { title: "Single", images: ["only.jpg"] };
const noImages = { title: "None", img: "fallback.jpg" };

// ─── Rendering ───────────────────────────────────────────────────────────────

describe("Carousel — rendering", () => {
  it("shows the first image on mount", () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    expect(wrapper.find("img.project-image").attributes("src")).toBe("a.jpg");
  });

  it("renders dots when there are multiple images", () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    expect(wrapper.findAll(".dot-button").length).toBe(3);
  });

  it("does not render dots with a single image", () => {
    const wrapper = mount(Carousel, { props: { project: single } });
    expect(wrapper.find(".dots").exists()).toBe(false);
  });

  it("first dot has active class initially", () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    expect(wrapper.findAll(".dot-button")[0].classes()).toContain("active");
    expect(wrapper.findAll(".dot-button")[1].classes()).not.toContain("active");
  });

  it("falls back to project.img when images array is empty", () => {
    const wrapper = mount(Carousel, { props: { project: noImages } });
    expect(wrapper.find("img.project-image").attributes("src")).toBe("fallback.jpg");
  });

  it("nav buttons are disabled when there are no images", () => {
    const wrapper = mount(Carousel, { props: { project: noImages } });
    expect(wrapper.find("button.left").element.disabled).toBe(true);
    expect(wrapper.find("button.right").element.disabled).toBe(true);
  });

  it("nav buttons have correct aria-labels", () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    expect(wrapper.find("button.left").attributes("aria-label")).toBe("Previous image");
    expect(wrapper.find("button.right").attributes("aria-label")).toBe("Next image");
  });
});

// ─── Navigation ──────────────────────────────────────────────────────────────

describe("Carousel — navigation", () => {
  it("next button advances to the second image", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("button.right").trigger("click");
    expect(wrapper.find("img.project-image").attributes("src")).toBe("b.jpg");
  });

  it("next button wraps from last to first", async () => {
    const wrapper = mount(Carousel, { props: { project: { ...multi, images: ["a.jpg", "b.jpg"] } } });
    await wrapper.find("button.right").trigger("click"); // → b
    await wrapper.find("button.right").trigger("click"); // → wraps to a
    expect(wrapper.find("img.project-image").attributes("src")).toBe("a.jpg");
  });

  it("prev button wraps from first to last", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("button.left").trigger("click");
    expect(wrapper.find("img.project-image").attributes("src")).toBe("c.jpg");
  });

  it("dot button navigates to the correct image", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.findAll(".dot-button")[2].trigger("click");
    expect(wrapper.find("img.project-image").attributes("src")).toBe("c.jpg");
  });

  it("active dot updates after navigation", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("button.right").trigger("click");
    expect(wrapper.findAll(".dot-button")[1].classes()).toContain("active");
    expect(wrapper.findAll(".dot-button")[0].classes()).not.toContain("active");
  });
});

// ─── Modal ───────────────────────────────────────────────────────────────────

describe("Carousel — modal", () => {
  it("opens modal when image is clicked", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("img.project-image").trigger("click");
    expect(wrapper.find(".modal").exists()).toBe(true);
  });

  it("modal shows current image", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("img.project-image").trigger("click");
    expect(wrapper.find("img.modal-content").attributes("src")).toBe("a.jpg");
  });

  it("closes modal via close button", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("img.project-image").trigger("click");
    await wrapper.find("button.modal-close").trigger("click");
    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("closes modal via Escape key", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    await wrapper.find("img.project-image").trigger("click");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(wrapper.find(".modal").exists()).toBe(false);
    wrapper.unmount();
  });

  it("does not open modal when images array is empty", async () => {
    const wrapper = mount(Carousel, { props: { project: noImages } });
    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("modal has role=dialog and aria-modal=true", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("img.project-image").trigger("click");
    const modal = wrapper.find(".modal");
    expect(modal.attributes("role")).toBe("dialog");
    expect(modal.attributes("aria-modal")).toBe("true");
  });
});

// ─── Keyboard navigation ─────────────────────────────────────────────────────

describe("Carousel — keyboard navigation", () => {
  it("ArrowRight advances image when carousel is focused", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    await wrapper.find(".carousel").trigger("focus");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("b.jpg");
    wrapper.unmount();
  });

  it("ArrowLeft goes back when carousel is focused", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    await wrapper.find(".carousel").trigger("focus");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    await nextTick();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("c.jpg"); // wrapped
    wrapper.unmount();
  });

  it("ArrowRight advances image when carousel is hovered", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    await wrapper.find(".carousel").trigger("mouseenter");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("b.jpg");
    wrapper.unmount();
  });

  it("keyboard does not fire when carousel is neither focused nor hovered", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("a.jpg"); // unchanged
    wrapper.unmount();
  });

  it("mouseleave stops keyboard navigation", async () => {
    const wrapper = mount(Carousel, { attachTo: document.body, props: { project: multi } });
    await wrapper.find(".carousel").trigger("mouseenter");
    await wrapper.find(".carousel").trigger("mouseleave");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("a.jpg"); // unchanged
    wrapper.unmount();
  });
});

// ─── Modal image correctness ──────────────────────────────────────────────────

describe("Carousel — modal image after navigation", () => {
  it("modal shows the image at the current index after navigation", async () => {
    const wrapper = mount(Carousel, { props: { project: multi } });
    await wrapper.find("button.right").trigger("click"); // navigate to b.jpg
    await wrapper.find("img.project-image").trigger("click"); // open modal
    expect(wrapper.find("img.modal-content").attributes("src")).toBe("b.jpg");
  });
});
