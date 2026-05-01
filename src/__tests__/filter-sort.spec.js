import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import FilterSort from "@/features/projects/components/FilterSort.vue";

const BASE_PROPS = {
  availableTags: ["vue", "react"],
  availableYears: [2023, 2024],
};

const mountFilterSort = (props = {}) => mount(FilterSort, { props: { ...BASE_PROPS, ...props } });

// ─── initial state ────────────────────────────────────────────────────────

describe("FilterSort — initial state", () => {
  it("defaults tag, year and sort to 'all' / 'created_desc'", () => {
    const wrapper = mountFilterSort();
    const [tagSel, yearSel, sortSel] = wrapper.findAll("select");
    expect(tagSel.element.value).toBe("all");
    expect(yearSel.element.value).toBe("all");
    expect(sortSel.element.value).toBe("created_desc");
  });

  it("initializes from initialFilters prop", () => {
    const wrapper = mountFilterSort({
      initialFilters: { tag: "vue", year: "2023", sortKey: "title_asc" },
    });
    const [tagSel, yearSel, sortSel] = wrapper.findAll("select");
    expect(tagSel.element.value).toBe("vue");
    expect(yearSel.element.value).toBe("2023");
    expect(sortSel.element.value).toBe("title_asc");
  });

  it("renders provided tags as options", () => {
    const wrapper = mountFilterSort();
    const tagOptions = wrapper.findAll("select")[0].findAll("option").map((o) => o.element.value);
    expect(tagOptions).toContain("vue");
    expect(tagOptions).toContain("react");
  });

  it("renders provided years as options", () => {
    const wrapper = mountFilterSort();
    const yearOptions = wrapper.findAll("select")[1].findAll("option").map((o) => o.element.value);
    expect(yearOptions).toContain("2023");
    expect(yearOptions).toContain("2024");
  });
});

// ─── emits on change ──────────────────────────────────────────────────────

describe("FilterSort — emits on change", () => {
  it("emits 'change' with selected tag", async () => {
    const wrapper = mountFilterSort();
    await wrapper.findAll("select")[0].setValue("vue");
    expect(wrapper.emitted("change")?.[0][0]).toMatchObject({ tag: "vue" });
  });

  it("emits 'change' with selected year", async () => {
    const wrapper = mountFilterSort();
    await wrapper.findAll("select")[1].setValue("2024");
    expect(wrapper.emitted("change")?.[0][0]).toMatchObject({ year: "2024" });
  });

  it("emits 'change' with selected sort key", async () => {
    const wrapper = mountFilterSort();
    await wrapper.findAll("select")[2].setValue("title_asc");
    expect(wrapper.emitted("change")?.[0][0]).toMatchObject({ sortKey: "title_asc" });
  });

  it("includes all three values in the emitted payload", async () => {
    const wrapper = mountFilterSort();
    await wrapper.findAll("select")[0].setValue("react");
    const payload = wrapper.emitted("change")?.[0][0];
    expect(payload).toHaveProperty("tag");
    expect(payload).toHaveProperty("year");
    expect(payload).toHaveProperty("sortKey");
  });
});

// ─── clear ────────────────────────────────────────────────────────────────

describe("FilterSort — clear", () => {
  it("emits 'clear' when the clear button is clicked", async () => {
    const wrapper = mountFilterSort();
    await wrapper.find("button").trigger("click");
    expect(wrapper.emitted("clear")).toBeTruthy();
  });

  it("emits 'change' with default values after clear", async () => {
    const wrapper = mountFilterSort({
      initialFilters: { tag: "vue", year: "2023", sortKey: "title_asc" },
    });
    await wrapper.find("button").trigger("click");
    const changeEmits = wrapper.emitted("change") ?? [];
    const lastPayload = changeEmits[changeEmits.length - 1][0];
    expect(lastPayload).toEqual({ tag: "all", year: "all", sortKey: "created_desc" });
  });

  it("resets select values to defaults after clear", async () => {
    const wrapper = mountFilterSort({
      initialFilters: { tag: "vue", year: "2023", sortKey: "title_asc" },
    });
    await wrapper.find("button").trigger("click");
    await nextTick();
    const [tagSel, yearSel, sortSel] = wrapper.findAll("select");
    expect(tagSel.element.value).toBe("all");
    expect(yearSel.element.value).toBe("all");
    expect(sortSel.element.value).toBe("created_desc");
  });
});

// ─── disabled ─────────────────────────────────────────────────────────────

describe("FilterSort — disabled", () => {
  it("disables all selects when disabled prop is true", () => {
    const wrapper = mountFilterSort({ disabled: true });
    wrapper.findAll("select").forEach((sel) => expect(sel.element.disabled).toBe(true));
  });

  it("disables the clear button when disabled prop is true", () => {
    const wrapper = mountFilterSort({ disabled: true });
    expect(wrapper.find("button").element.disabled).toBe(true);
  });
});

// ─── watch on initialFilters ──────────────────────────────────────────────

describe("FilterSort — reacts to initialFilters prop changes", () => {
  it("updates selections when initialFilters changes", async () => {
    const wrapper = mountFilterSort({
      initialFilters: { tag: "all", year: "all", sortKey: "created_desc" },
    });
    await wrapper.setProps({ initialFilters: { tag: "react", year: "2024", sortKey: "title_desc" } });
    await nextTick();
    const [tagSel, yearSel, sortSel] = wrapper.findAll("select");
    expect(tagSel.element.value).toBe("react");
    expect(yearSel.element.value).toBe("2024");
    expect(sortSel.element.value).toBe("title_desc");
  });
});

// ─── edge cases ───────────────────────────────────────────────────────────

describe("FilterSort — edge cases", () => {
  it("renders only the 'All' option when availableTags is empty", () => {
    const wrapper = mountFilterSort({ availableTags: [] });
    const tagOptions = wrapper.findAll("select")[0].findAll("option");
    expect(tagOptions).toHaveLength(1);
    expect(tagOptions[0].element.value).toBe("all");
  });

  it("renders only the 'All' option when availableYears is empty", () => {
    const wrapper = mountFilterSort({ availableYears: [] });
    const yearOptions = wrapper.findAll("select")[1].findAll("option");
    expect(yearOptions).toHaveLength(1);
    expect(yearOptions[0].element.value).toBe("all");
  });

  it("falls back to 'all' when initialFilters fields are null", () => {
    const wrapper = mountFilterSort({
      initialFilters: { tag: null, year: null, sortKey: null },
    });
    const [tagSel, yearSel, sortSel] = wrapper.findAll("select");
    expect(tagSel.element.value).toBe("all");
    expect(yearSel.element.value).toBe("all");
    expect(sortSel.element.value).toBe("created_desc");
  });

  it("accumulated payload reflects all current selections", async () => {
    const wrapper = mountFilterSort();
    await wrapper.findAll("select")[0].setValue("vue");
    await wrapper.findAll("select")[1].setValue("2023");
    const emits = wrapper.emitted("change") ?? [];
    const lastPayload = emits[emits.length - 1][0];
    expect(lastPayload).toEqual({ tag: "vue", year: "2023", sortKey: "created_desc" });
  });
});
