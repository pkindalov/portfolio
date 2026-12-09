import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import Skills from "@/features/skills/components/SkillsSection.vue";

vi.mock("@/features/skills/data/skillData.js", () => ({
  default: [
    {
      id: 1,
      title: "Web Development",
      skills: [
        { name: "JavaScript", percent: 90 },
        { name: "TypeScript", percent: 60 },
      ],
    },
    {
      id: 2,
      title: "Tools & Technologies",
      skills: [{ name: "Git", percent: 85 }],
    },
  ],
}));

describe("Skills — rendering", () => {
  it("renders the 'Skills & Expertise' heading", () => {
    const wrapper = mount(Skills);
    expect(wrapper.find("h2.section-title").text()).toBe("Skills & Expertise");
  });

  it("renders a SkillCategory for each category in the data", () => {
    const wrapper = mount(Skills);
    expect(wrapper.findAll(".skill-category").length).toBe(2);
  });

  it("renders the category titles", () => {
    const wrapper = mount(Skills);
    const titles = wrapper.findAll("h3.category-title").map((h) => h.text());
    expect(titles).toContain("Web Development");
    expect(titles).toContain("Tools & Technologies");
  });

  it("renders skill items for all skills across categories", () => {
    const wrapper = mount(Skills);
    expect(wrapper.findAll(".skill-item").length).toBe(3);
  });

  it("renders skill names from the data", () => {
    const wrapper = mount(Skills);
    const names = wrapper.findAll(".skill-name").map((el) => el.text());
    expect(names).toContain("JavaScript");
    expect(names).toContain("Git");
  });

  it("renders progress bars whose widths match the skill percentages in the data", () => {
    const wrapper = mount(Skills);
    const styles = wrapper.findAll(".skill-progress").map((el) => el.attributes("style"));
    expect(styles.some((s) => s.includes("width: 90%"))).toBe(true);
    expect(styles.some((s) => s.includes("width: 85%"))).toBe(true);
  });
});
