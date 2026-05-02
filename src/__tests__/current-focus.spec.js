import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import CurrentFocus from "@/features/current-focus/components/CurrentFocus.vue";

vi.mock("@/features/current-focus/data/focuses.js", () => ({
  focuses: [
    {
      header: "Focus A",
      status: "In Progress",
      description: "Desc A",
      progressNumPercent: 50,
      milestonesCompleted: ["Done step"],
      milestonesActive: ["Active step"],
    },
    {
      header: "Focus B",
      status: "Completed",
      description: "Desc B",
      progressNumPercent: 100,
      milestonesCompleted: ["All done"],
      milestonesActive: [],
    },
  ],
}));

describe("CurrentFocus — rendering", () => {
  it("renders the section heading", () => {
    const wrapper = mount(CurrentFocus);
    expect(wrapper.find("h2.section-title").text()).toBe("What I'm Working On");
  });

  it("renders a FocusItem for each entry in the data", () => {
    const wrapper = mount(CurrentFocus);
    expect(wrapper.findAll(".focus-item").length).toBe(2);
  });

  it("passes the header to each FocusItem", () => {
    const wrapper = mount(CurrentFocus);
    const items = wrapper.findAll(".focus-item");
    expect(items[0].find("h3").text()).toBe("Focus A");
    expect(items[1].find("h3").text()).toBe("Focus B");
  });

  it("passes status to each FocusItem", () => {
    const wrapper = mount(CurrentFocus);
    const statuses = wrapper.findAll(".focus-status").map((el) => el.text());
    expect(statuses).toContain("In Progress");
    expect(statuses).toContain("Completed");
  });

  it("passes progressNumPercent to each FocusItem", () => {
    const wrapper = mount(CurrentFocus);
    const percents = wrapper.findAll(".progress-percent").map((el) => el.text());
    expect(percents).toContain("50%");
    expect(percents).toContain("100%");
  });

  it("passes milestonesCompleted through to each FocusItem", () => {
    const wrapper = mount(CurrentFocus);
    const completed = wrapper.findAll(".milestone.completed");
    expect(completed.some((el) => el.text().includes("Done step"))).toBe(true);
    expect(completed.some((el) => el.text().includes("All done"))).toBe(true);
  });

  it("passes milestonesActive through to each FocusItem", () => {
    const wrapper = mount(CurrentFocus);
    const active = wrapper.findAll(".milestone.active");
    expect(active.some((el) => el.text().includes("Active step"))).toBe(true);
  });
});
