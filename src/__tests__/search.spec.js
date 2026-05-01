import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import Search from "@/shared/components/ui/Search.vue";

const noop = vi.fn().mockResolvedValue([]);

beforeEach(() => {
  noop.mockClear();
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("Search — structure", () => {
  it("renders the search input", () => {
    const wrapper = mount(Search, { props: { search: noop } });
    expect(wrapper.find("input.search-input").exists()).toBe(true);
  });

  it("does not render the search button by default", () => {
    const wrapper = mount(Search, { props: { search: noop } });
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("renders the search button when buttonSearch is true", () => {
    const wrapper = mount(Search, { props: { search: noop, buttonSearch: true } });
    expect(wrapper.find("button").exists()).toBe(true);
  });

  it("shows 'Search' label when not loading", () => {
    const wrapper = mount(Search, { props: { search: noop, buttonSearch: true } });
    expect(wrapper.find("button").text()).toBe("Search");
  });
});

// ─── keyword prop sync ───────────────────────────────────────────────────────

describe("Search — keyword prop sync", () => {
  it("prefills input with keyword prop", () => {
    const wrapper = mount(Search, { props: { search: noop, keyword: "vue" } });
    expect(wrapper.find("input").element.value).toBe("vue");
  });

  it("updates input when keyword prop changes", async () => {
    const wrapper = mount(Search, { props: { search: noop, keyword: "vue" } });
    await wrapper.setProps({ keyword: "react" });
    expect(wrapper.find("input").element.value).toBe("react");
  });

  it("clears input when keyword prop becomes empty", async () => {
    const wrapper = mount(Search, { props: { search: noop, keyword: "vue" } });
    await wrapper.setProps({ keyword: "" });
    expect(wrapper.find("input").element.value).toBe("");
  });
});

// ─── Behavior ────────────────────────────────────────────────────────────────

describe("Search — behavior", () => {
  it("emits clear when Enter is pressed with empty input", async () => {
    const wrapper = mount(Search, { props: { search: noop } });
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("clear")).toBeTruthy();
  });

  it("emits clear when Enter is pressed with whitespace-only input", async () => {
    const wrapper = mount(Search, { props: { search: noop } });
    await wrapper.find("input").setValue("   ");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("clear")).toBeTruthy();
  });

  it("calls the search prop with (1, itemsPerPage, term, false) on Enter", async () => {
    const searchFn = vi.fn().mockResolvedValue([{ id: 1 }]);
    const wrapper = mount(Search, { props: { search: searchFn, itemsPerPage: 5 } });
    await wrapper.find("input").setValue("hello");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    await flushPromises();
    expect(searchFn).toHaveBeenCalledWith(1, 5, "hello", false);
  });

  it("emits search event with data and keyword after successful search", async () => {
    const results = [{ id: 1 }];
    const searchFn = vi.fn().mockResolvedValue(results);
    const wrapper = mount(Search, { props: { search: searchFn } });
    await wrapper.find("input").setValue("hello");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    await flushPromises();
    const [emittedPayload] = wrapper.emitted("search")[0];
    expect(emittedPayload).toEqual({ data: results, keyword: "hello" });
  });

  it("button click triggers search", async () => {
    const searchFn = vi.fn().mockResolvedValue([]);
    const wrapper = mount(Search, { props: { search: searchFn, buttonSearch: true } });
    await wrapper.find("input").setValue("test");
    await wrapper.find("button").trigger("click");
    await flushPromises();
    expect(searchFn).toHaveBeenCalled();
  });

  it("emits search with empty data when search prop throws", async () => {
    const searchFn = vi.fn().mockRejectedValue(new Error("Network error"));
    const wrapper = mount(Search, { props: { search: searchFn } });
    await wrapper.find("input").setValue("fail");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    await flushPromises();
    const [emittedPayload] = wrapper.emitted("search")[0];
    expect(emittedPayload.data).toEqual([]);
    expect(emittedPayload.keyword).toBe("fail");
  });

  it("non-Enter keydown does not trigger search", async () => {
    const searchFn = vi.fn().mockResolvedValue([]);
    const wrapper = mount(Search, { props: { search: searchFn } });
    await wrapper.find("input").setValue("hello");
    await wrapper.find("input").trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    expect(searchFn).not.toHaveBeenCalled();
  });

  it("button shows 'Searching…' and is disabled while loading", async () => {
    let resolve;
    const searchFn = vi.fn().mockImplementation(() => new Promise((r) => { resolve = r; }));
    const wrapper = mount(Search, { props: { search: searchFn, buttonSearch: true } });
    await wrapper.find("input").setValue("hello");
    await wrapper.find("button").trigger("click");
    expect(wrapper.find("button").text()).toBe("Searching…");
    expect(wrapper.find("button").element.disabled).toBe(true);
    resolve([]);
  });
});
