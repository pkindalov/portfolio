import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import CurrentFocus from "@/features/current-focus/components/CurrentFocus.vue";

const mockFetchFocuses = vi.hoisted(() => vi.fn());

const mockStore = vi.hoisted(() => ({
  focuses: [
    {
      id: 1,
      title: "Focus A",
      status: "active",
      description: "Desc A",
      progress: 50,
      image_url: null,
      milestones_completed: ["Done step"],
      milestones_active: ["Active step"],
    },
    {
      id: 2,
      title: "Focus B",
      status: "completed",
      description: "Desc B",
      progress: 100,
      image_url: null,
      milestones_completed: ["All done"],
      milestones_active: [],
    },
  ],
  isLoading: false,
  loadingError: null,
  fetchFocuses: mockFetchFocuses,
}));

vi.mock("@/features/current-focus/stores/currentFocus.js", () => ({
  useCurrentFocusStore: () => mockStore,
}));

const mountComponent = () =>
  mount(CurrentFocus, { global: { plugins: [createPinia()] } });

beforeEach(() => {
  mockFetchFocuses.mockReset();
});

describe("CurrentFocus — rendering", () => {
  it("renders the section heading", () => {
    const wrapper = mountComponent();
    expect(wrapper.find("h2.section-title").text()).toBe("What I'm Working On");
  });

  it("renders a FocusItem for each entry in the data", () => {
    const wrapper = mountComponent();
    expect(wrapper.findAll(".focus-item").length).toBe(2);
  });

  it("passes the header to each FocusItem", () => {
    const wrapper = mountComponent();
    const items = wrapper.findAll(".focus-item");
    expect(items[0].find("h3").text()).toBe("Focus A");
    expect(items[1].find("h3").text()).toBe("Focus B");
  });

  it("maps raw DB status values to readable labels", () => {
    const wrapper = mountComponent();
    const statuses = wrapper.findAll(".focus-status").map((el) => el.text());
    expect(statuses).toContain("Active");
    expect(statuses).toContain("Completed");
  });

  it("passes progressNumPercent to each FocusItem", () => {
    const wrapper = mountComponent();
    const percents = wrapper.findAll(".progress-percent").map((el) => el.text());
    expect(percents).toContain("50%");
    expect(percents).toContain("100%");
  });

  it("passes milestonesCompleted through to each FocusItem", () => {
    const wrapper = mountComponent();
    const completed = wrapper.findAll(".milestone.completed");
    expect(completed.some((el) => el.text().includes("Done step"))).toBe(true);
    expect(completed.some((el) => el.text().includes("All done"))).toBe(true);
  });

  it("passes milestonesActive through to each FocusItem", () => {
    const wrapper = mountComponent();
    const active = wrapper.findAll(".milestone.active");
    expect(active.some((el) => el.text().includes("Active step"))).toBe(true);
  });
});
