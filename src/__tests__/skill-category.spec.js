import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SkillCategory from "@/features/skills/components/SkillCategory.vue";

const skills = [
  { name: "JavaScript", percent: 90 },
  { name: "TypeScript", percent: 60 },
];

const mountCategory = (props = {}) => mount(SkillCategory, { props });

describe("SkillCategory — rendering", () => {
  it("renders the category title", () => {
    const wrapper = mountCategory({ title: "Web Dev", skills });
    expect(wrapper.find("h3.category-title").text()).toBe("Web Dev");
  });

  it("renders a SkillItem for each skill", () => {
    const wrapper = mountCategory({ title: "Web Dev", skills });
    expect(wrapper.findAll(".skill-item").length).toBe(2);
  });

  it("renders no skill items when skills array is empty", () => {
    const wrapper = mountCategory({ title: "Empty", skills: [] });
    expect(wrapper.findAll(".skill-item").length).toBe(0);
  });

  it("passes name and percent to each SkillItem", () => {
    const wrapper = mountCategory({ title: "Web Dev", skills });
    const items = wrapper.findAll(".skill-item");
    expect(items[0].find(".skill-name").text()).toBe("JavaScript");
    expect(items[1].find(".skill-name").text()).toBe("TypeScript");
  });

  it("renders skill percent for each item", () => {
    const wrapper = mountCategory({ title: "Web Dev", skills });
    const percents = wrapper.findAll(".skill-percent").map((el) => el.text());
    expect(percents).toContain("90%");
    expect(percents).toContain("60%");
  });
});
