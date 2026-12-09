import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import Hero from "@/features/beyond-code/components/BeyondCodeHero.vue";

describe("BeyondCode Hero — rendering", () => {
  it("renders the main section title", () => {
    const wrapper = mount(Hero);
    expect(wrapper.find("h1.section-title").text()).toBe("My Personal Life & Hobbies");
  });

  it("renders the 'Personal Journey' badge", () => {
    const wrapper = mount(Hero);
    expect(wrapper.text()).toContain("Personal Journey");
  });

  it("renders the 'Continuous Learning' badge", () => {
    const wrapper = mount(Hero);
    expect(wrapper.text()).toContain("Continuous Learning");
  });

  it("renders the hero description paragraph", () => {
    const wrapper = mount(Hero);
    expect(wrapper.find(".hero-description").exists()).toBe(true);
    expect(wrapper.find(".hero-description").text().length).toBeGreaterThan(10);
  });

  it("renders two hero badges", () => {
    const wrapper = mount(Hero);
    expect(wrapper.findAll(".hero-badge").length).toBe(2);
  });
});
