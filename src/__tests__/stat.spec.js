import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import Stat from "@/features/about/components/AboutStat.vue";

const mountStat = (props = {}) => mount(Stat, { props });

describe("Stat — rendering", () => {
  it("renders the stat number", () => {
    const wrapper = mountStat({ statNumber: "42", statLabel: "Projects" });
    expect(wrapper.find(".stat-number").text()).toBe("42");
  });

  it("renders the stat label", () => {
    const wrapper = mountStat({ statNumber: "42", statLabel: "Projects" });
    expect(wrapper.find(".stat-label").text()).toBe("Projects");
  });

  it("renders empty strings when no props are passed", () => {
    const wrapper = mountStat();
    expect(wrapper.find(".stat-number").text()).toBe("");
    expect(wrapper.find(".stat-label").text()).toBe("");
  });

  it("updates when props change", async () => {
    const wrapper = mountStat({ statNumber: "1", statLabel: "Year" });
    await wrapper.setProps({ statNumber: "5", statLabel: "Years" });
    expect(wrapper.find(".stat-number").text()).toBe("5");
    expect(wrapper.find(".stat-label").text()).toBe("Years");
  });
});
