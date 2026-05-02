import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount } from "@vue/test-utils";
import SelectCategory from "@/features/admin/components/projects/categories/SelectCategory.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockGetAllCategories = vi.hoisted(() => vi.fn());
const mockCategoriesStore = vi.hoisted(() => ({
  getAllCategories: mockGetAllCategories,
  categories: [],
}));

vi.mock("@/features/projects/stores/categories.js", () => ({
  useCategoriesStore: () => mockCategoriesStore,
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountSelect = (props = {}) =>
  mount(SelectCategory, { props: { id: "cat", name: "cat", ...props } });

const sampleCategories = [
  { id: 1, name: "Web Development" },
  { id: 2, name: "Open Source" },
];

beforeEach(() => {
  mockGetAllCategories.mockReset();
  mockCategoriesStore.categories = [];
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("SelectCategory — structure", () => {
  it("renders a 'Category' label text", () => {
    const wrapper = mountSelect();
    expect(wrapper.find(".label-text").text()).toBe("Category");
  });

  it("renders a select element", () => {
    const wrapper = mountSelect();
    expect(wrapper.find("select").exists()).toBe(true);
  });
});

// ─── Empty state ──────────────────────────────────────────────────────────────

describe("SelectCategory — empty categories", () => {
  it("select is disabled when categories list is empty", () => {
    const wrapper = mountSelect();
    expect(wrapper.find("select").element.disabled).toBe(true);
  });

  it("shows 'No Categories found.' option when categories is empty", () => {
    const wrapper = mountSelect();
    const options = wrapper.findAll("option");
    expect(options.some((o) => o.text() === "No Categories found.")).toBe(true);
  });
});

// ─── With categories ──────────────────────────────────────────────────────────

describe("SelectCategory — with categories", () => {
  beforeEach(() => {
    mockCategoriesStore.categories = sampleCategories;
  });

  it("select is enabled when categories are present", () => {
    const wrapper = mountSelect();
    expect(wrapper.find("select").element.disabled).toBe(false);
  });

  it("renders an option for each category", () => {
    const wrapper = mountSelect();
    const optionTexts = wrapper.findAll("option").map((o) => o.text());
    expect(optionTexts).toContain("Web Development");
    expect(optionTexts).toContain("Open Source");
  });

  it("shows 'Select Category' placeholder when defaultSelected is 0", () => {
    const wrapper = mountSelect({ defaultSelected: 0 });
    const optionTexts = wrapper.findAll("option").map((o) => o.text());
    expect(optionTexts).toContain("Select Category");
  });

  it("does not show 'Select Category' placeholder when defaultSelected is non-zero", () => {
    const wrapper = mountSelect({ defaultSelected: 1 });
    const optionTexts = wrapper.findAll("option").map((o) => o.text());
    expect(optionTexts).not.toContain("Select Category");
  });
});

// ─── Emit ────────────────────────────────────────────────────────────────────

describe("SelectCategory — emit", () => {
  it("emits emitSelectedCategory with the selected id when select changes", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = mountSelect({ defaultSelected: 0 });
    await wrapper.find("select").setValue(2);
    await wrapper.find("select").trigger("change");
    expect(wrapper.emitted("emitSelectedCategory")).toBeTruthy();
    expect(wrapper.emitted("emitSelectedCategory")[0]).toEqual([2]);
  });
});

// ─── Mount behaviour ─────────────────────────────────────────────────────────

describe("SelectCategory — mount", () => {
  it("calls store.getAllCategories on mount", () => {
    mountSelect();
    expect(mockGetAllCategories).toHaveBeenCalled();
  });
});
