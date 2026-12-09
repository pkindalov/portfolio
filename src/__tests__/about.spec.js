import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import AboutSection from "@/features/about/components/AboutSection.vue";
import aboutStats, { yearsExperience } from "@/features/about/data/aboutStats.js";

vi.mock("@/supabase.js", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    }),
  },
}));

describe("About — years of experience", () => {
  it("uses the shared value in the intro text", () => {
    const wrapper = mount(AboutSection, { global: { plugins: [createPinia()] } });
    expect(wrapper.text()).toContain(`${yearsExperience} years of`);
  });

  it("uses the shared value in the stats data", () => {
    const yearsStat = aboutStats.find((stat) => stat.label === "Years Experience");
    expect(yearsStat.number).toBe(yearsExperience);
  });
});
