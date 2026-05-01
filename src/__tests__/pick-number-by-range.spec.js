import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import PickNumberByRange from "@/shared/components/ui/PickNumberByRange.vue";

const mountPicker = (props) => mount(PickNumberByRange, { props });

// ─── Options ─────────────────────────────────────────────────────────────────

describe("PickNumberByRange — options", () => {
  it("renders options from start to end inclusive", () => {
    const wrapper = mountPicker({ start: 1, end: 5 });
    const options = wrapper.findAll("option");
    expect(options.length).toBe(5);
    expect(options[0].text()).toBe("1");
    expect(options[4].text()).toBe("5");
  });

  it("handles reversed range (start > end) by sorting low to high", () => {
    const wrapper = mountPicker({ start: 5, end: 1 });
    const options = wrapper.findAll("option");
    expect(options.length).toBe(5);
    expect(options[0].text()).toBe("1");
    expect(options[4].text()).toBe("5");
  });

  it("renders a single option when start equals end", () => {
    const wrapper = mountPicker({ start: 3, end: 3 });
    expect(wrapper.findAll("option").length).toBe(1);
    expect(wrapper.find("option").text()).toBe("3");
  });

  it("selects the defaultSelected value initially", () => {
    const wrapper = mountPicker({ start: 2000, end: 2025, defaultSelected: 2020 });
    expect(wrapper.find("select").element.value).toBe("2020");
  });
});

// ─── Label ───────────────────────────────────────────────────────────────────

describe("PickNumberByRange — label", () => {
  it("renders the Year label", () => {
    const wrapper = mountPicker({ start: 1, end: 5 });
    expect(wrapper.find(".label-text").text()).toBe("Year");
  });
});

// ─── Disabled ────────────────────────────────────────────────────────────────

describe("PickNumberByRange — disabled", () => {
  it("disables the select when disabled prop is true", () => {
    const wrapper = mountPicker({ start: 1, end: 5, disabled: true });
    expect(wrapper.find("select").element.disabled).toBe(true);
  });

  it("enables the select when disabled prop is false", () => {
    const wrapper = mountPicker({ start: 1, end: 5, disabled: false });
    expect(wrapper.find("select").element.disabled).toBe(false);
  });
});

// ─── Emit ────────────────────────────────────────────────────────────────────

describe("PickNumberByRange — emit", () => {
  it("emits emitPickNumber when selection changes", async () => {
    const wrapper = mountPicker({ start: 1, end: 5, defaultSelected: 1 });
    await wrapper.find("select").setValue(3);
    expect(wrapper.emitted("emitPickNumber")).toBeTruthy();
  });

  it("emits the newly selected number", async () => {
    const wrapper = mountPicker({ start: 1, end: 5, defaultSelected: 1 });
    await wrapper.find("select").setValue(4);
    const emitted = wrapper.emitted("emitPickNumber");
    expect(Number(emitted[0][0])).toBe(4);
  });
});

// ─── Props passthrough ────────────────────────────────────────────────────────

describe("PickNumberByRange — props passthrough", () => {
  it("applies the id prop to the select element", () => {
    const wrapper = mountPicker({ start: 1, end: 5, id: "year-picker" });
    expect(wrapper.find("select").attributes("id")).toBe("year-picker");
  });
});
