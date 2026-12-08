import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import About from "@/features/about/components/About.vue";
import aboutStats, { yearsExperience } from "@/features/about/data/aboutStats.js";

describe("About — years of experience", () => {
  it("uses the shared value in the intro text", () => {
    const wrapper = mount(About);
    expect(wrapper.text()).toContain(`${yearsExperience} years of`);
  });

  it("uses the shared value in the stats data", () => {
    const yearsStat = aboutStats.find((stat) => stat.label === "Years Experience");
    expect(yearsStat.number).toBe(yearsExperience);
  });
});
