import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SkillItem from "@/features/skills/components/SkillItem.vue";

const mountItem = (props = {}) => mount(SkillItem, { props });

describe("SkillItem — rendering", () => {
  it("renders the skill name", () => {
    const wrapper = mountItem({ name: "JavaScript", percent: 90 });
    expect(wrapper.find(".skill-name").text()).toBe("JavaScript");
  });

  it("renders the percent with % suffix", () => {
    const wrapper = mountItem({ name: "JavaScript", percent: 90 });
    expect(wrapper.find(".skill-percent").text()).toBe("90%");
  });

  it("sets progress bar width to the given percent", () => {
    const wrapper = mountItem({ name: "Vue", percent: 70 });
    expect(wrapper.find(".skill-progress").attributes("style")).toContain("width: 70%");
  });

  it("handles 0 percent", () => {
    const wrapper = mountItem({ name: "New Skill", percent: 0 });
    expect(wrapper.find(".skill-percent").text()).toBe("0%");
    expect(wrapper.find(".skill-progress").attributes("style")).toContain("width: 0%");
  });

  it("handles 100 percent", () => {
    const wrapper = mountItem({ name: "HTML", percent: 100 });
    expect(wrapper.find(".skill-percent").text()).toBe("100%");
    expect(wrapper.find(".skill-progress").attributes("style")).toContain("width: 100%");
  });

  it("updates name, percent text, and bar width when props change reactively", async () => {
    const wrapper = mountItem({ name: "Old", percent: 20 });
    await wrapper.setProps({ name: "New", percent: 80 });
    expect(wrapper.find(".skill-name").text()).toBe("New");
    expect(wrapper.find(".skill-percent").text()).toBe("80%");
    expect(wrapper.find(".skill-progress").attributes("style")).toContain("width: 80%");
  });
});
