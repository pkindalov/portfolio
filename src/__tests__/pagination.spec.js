import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import Pagination from "@/shared/components/ui/BasePagination.vue";

const mountPagination = (props) => mount(Pagination, { props });

const pageButtons = (wrapper) =>
  wrapper.findAll("button").filter((b) => b.text() !== "Prev" && b.text() !== "Next");

const prevBtn = (wrapper) => wrapper.findAll("button").find((b) => b.text() === "Prev");
const nextBtn = (wrapper) => wrapper.findAll("button").find((b) => b.text() === "Next");

// ─── rendering ────────────────────────────────────────────────────────────

describe("Pagination — rendering", () => {
  it("renders the correct number of page buttons", () => {
    const wrapper = mountPagination({ page: 1, totalPages: 5 });
    expect(pageButtons(wrapper)).toHaveLength(5);
  });

  it("marks only the current page as active", () => {
    const wrapper = mountPagination({ page: 3, totalPages: 5 });
    const active = wrapper.findAll("button.active");
    expect(active).toHaveLength(1);
    expect(active[0].text()).toBe("3");
  });

  it("shows page text when showPageText is true", () => {
    const wrapper = mountPagination({ page: 2, totalPages: 4, showPageText: true });
    expect(wrapper.find("span").text()).toBe("Page 2 of 4");
  });

  it("does not render page text by default", () => {
    const wrapper = mountPagination({ page: 1, totalPages: 3 });
    expect(wrapper.find("span").exists()).toBe(false);
  });
});

// ─── prev / next disabled state ───────────────────────────────────────────

describe("Pagination — Prev/Next disabled state", () => {
  it("disables Prev on page 1", () => {
    expect(prevBtn(mountPagination({ page: 1, totalPages: 3 })).element.disabled).toBe(true);
  });

  it("disables Next on the last page", () => {
    expect(nextBtn(mountPagination({ page: 3, totalPages: 3 })).element.disabled).toBe(true);
  });

  it("enables both Prev and Next on a middle page", () => {
    const wrapper = mountPagination({ page: 2, totalPages: 3 });
    expect(prevBtn(wrapper).element.disabled).toBe(false);
    expect(nextBtn(wrapper).element.disabled).toBe(false);
  });
});

// ─── emits ────────────────────────────────────────────────────────────────

describe("Pagination — emits", () => {
  it("emits 'change' with the clicked page number", async () => {
    const wrapper = mountPagination({ page: 1, totalPages: 3 });
    await pageButtons(wrapper)[1].trigger("click"); // page 2
    expect(wrapper.emitted("change")?.[0][0]).toBe(2);
  });

  it("does not emit 'change' when clicking the current page", async () => {
    const wrapper = mountPagination({ page: 2, totalPages: 3 });
    await pageButtons(wrapper)[1].trigger("click"); // current page 2
    expect(wrapper.emitted("change")).toBeFalsy();
  });

  it("emits next page when Next is clicked", async () => {
    const wrapper = mountPagination({ page: 2, totalPages: 5 });
    await nextBtn(wrapper).trigger("click");
    expect(wrapper.emitted("change")?.[0][0]).toBe(3);
  });

  it("emits prev page when Prev is clicked", async () => {
    const wrapper = mountPagination({ page: 3, totalPages: 5 });
    await prevBtn(wrapper).trigger("click");
    expect(wrapper.emitted("change")?.[0][0]).toBe(2);
  });
});

// ─── disabled prop ────────────────────────────────────────────────────────

describe("Pagination — disabled", () => {
  it("disables all buttons when disabled is true", () => {
    const wrapper = mountPagination({ page: 2, totalPages: 3, disabled: true });
    wrapper.findAll("button").forEach((btn) => expect(btn.element.disabled).toBe(true));
  });

  it("does not emit 'change' when disabled and a page is clicked", async () => {
    const wrapper = mountPagination({ page: 1, totalPages: 3, disabled: true });
    await pageButtons(wrapper)[1].trigger("click");
    expect(wrapper.emitted("change")).toBeFalsy();
  });
});

// ─── edge cases ───────────────────────────────────────────────────────────

describe("Pagination — edge cases", () => {
  it("clamps page prop of 0 to 1 and marks page 1 active", () => {
    const wrapper = mountPagination({ page: 0, totalPages: 3 });
    expect(wrapper.find("button.active").text()).toBe("1");
  });

  it("clamps totalPages of 0 to 1 and renders a single page button", () => {
    const wrapper = mountPagination({ page: 1, totalPages: 0 });
    expect(pageButtons(wrapper)).toHaveLength(1);
  });

  it("does not emit when clicking beyond totalPages boundary (Next on last page)", async () => {
    const wrapper = mountPagination({ page: 3, totalPages: 3 });
    await nextBtn(wrapper).trigger("click");
    expect(wrapper.emitted("change")).toBeFalsy();
  });

  it("single page: both Prev and Next are disabled simultaneously", () => {
    const wrapper = mountPagination({ page: 1, totalPages: 1 });
    expect(prevBtn(wrapper).element.disabled).toBe(true);
    expect(nextBtn(wrapper).element.disabled).toBe(true);
  });

  it("floors a non-integer page prop and marks the correct page active", () => {
    const wrapper = mountPagination({ page: 2.9, totalPages: 5 });
    expect(wrapper.find("button.active").text()).toBe("2");
  });

  it("showPageText displays the clamped page number when page prop is 0", () => {
    const wrapper = mountPagination({ page: 0, totalPages: 3, showPageText: true });
    expect(wrapper.find("span").text()).toBe("Page 1 of 3");
  });
});
