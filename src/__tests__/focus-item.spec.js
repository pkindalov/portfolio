import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import FocusItem from "@/features/current-focus/components/FocusItem.vue";

const base = {
  header: "Working on portfolio",
  status: "In Progress",
  description: "Improving my work.",
  progressNumPercent: 75,
  milestonesCompleted: ["Design done", "Auth done"],
  milestonesActive: ["Working on tests"],
};

const mountItem = (props = base) => mount(FocusItem, { props });

describe("FocusItem — rendering", () => {
  it("renders the header", () => {
    const wrapper = mountItem();
    expect(wrapper.find("h3").text()).toBe("Working on portfolio");
  });

  it("renders the status badge", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".focus-status").text()).toBe("In Progress");
  });

  it("renders the description", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".focus-description").text()).toBe("Improving my work.");
  });

  it("renders the progress percent", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".progress-percent").text()).toBe("75%");
  });

  it("sets progress bar width based on progressNumPercent", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".progress-bar-fill").attributes("style")).toContain("width: 75%");
  });

  it("uses default status 'In Progress' when status prop is omitted", () => {
    const wrapper = mount(FocusItem, {
      props: { header: "Test", description: "", progressNumPercent: 0, milestonesCompleted: [], milestonesActive: [] },
    });
    expect(wrapper.find(".focus-status").text()).toBe("In Progress");
  });
});

describe("FocusItem — milestones", () => {
  it("renders completed milestones with .completed class", () => {
    const wrapper = mountItem();
    const completed = wrapper.findAll(".milestone.completed");
    expect(completed.length).toBe(2);
    expect(completed[0].text()).toContain("Design done");
    expect(completed[1].text()).toContain("Auth done");
  });

  it("renders active milestones with .active class", () => {
    const wrapper = mountItem();
    const active = wrapper.findAll(".milestone.active");
    expect(active.length).toBe(1);
    expect(active[0].text()).toContain("Working on tests");
  });

  it("renders no completed milestones when array is empty", () => {
    const wrapper = mountItem({ ...base, milestonesCompleted: [] });
    expect(wrapper.findAll(".milestone.completed").length).toBe(0);
  });

  it("renders no active milestones when array is empty", () => {
    const wrapper = mountItem({ ...base, milestonesActive: [] });
    expect(wrapper.findAll(".milestone.active").length).toBe(0);
  });

  it("completed milestone text is prefixed with ✓", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".milestone.completed").text()).toMatch(/^✓/);
  });

  it("active milestone text is prefixed with →", () => {
    const wrapper = mountItem();
    expect(wrapper.find(".milestone.active").text()).toMatch(/^→/);
  });
});

describe("FocusItem — progress boundary values", () => {
  it("sets progress bar width to 0% when progressNumPercent is 0", () => {
    const wrapper = mount(FocusItem, { props: { ...base, progressNumPercent: 0 } });
    expect(wrapper.find(".progress-bar-fill").attributes("style")).toContain("width: 0%");
    expect(wrapper.find(".progress-percent").text()).toBe("0%");
  });

  it("sets progress bar width to 100% when progressNumPercent is 100", () => {
    const wrapper = mount(FocusItem, { props: { ...base, progressNumPercent: 100 } });
    expect(wrapper.find(".progress-bar-fill").attributes("style")).toContain("width: 100%");
    expect(wrapper.find(".progress-percent").text()).toBe("100%");
  });

  it("updates progress bar and percent text when progressNumPercent prop changes reactively", async () => {
    const wrapper = mountItem();
    await wrapper.setProps({ progressNumPercent: 90 });
    expect(wrapper.find(".progress-bar-fill").attributes("style")).toContain("width: 90%");
    expect(wrapper.find(".progress-percent").text()).toBe("90%");
  });
});
