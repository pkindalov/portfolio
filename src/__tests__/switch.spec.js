import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import Switch from "@/shared/components/ui/BaseSwitch.vue";

const mountSwitch = (props = {}) => mount(Switch, { props });

describe("Switch — structure", () => {
  it("renders a checkbox input", () => {
    const wrapper = mountSwitch();
    expect(wrapper.find("input[type='checkbox']").exists()).toBe(true);
  });

  it("renders the toggle track and thumb", () => {
    const wrapper = mountSwitch();
    expect(wrapper.find(".toggle-track").exists()).toBe(true);
    expect(wrapper.find(".toggle-thumb").exists()).toBe(true);
  });

  it("renders the toggle text", () => {
    const wrapper = mountSwitch();
    expect(wrapper.find(".toggle-text").exists()).toBe(true);
  });
});

describe("Switch — modelValue binding", () => {
  it("checkbox is unchecked when modelValue is false", () => {
    const wrapper = mountSwitch({ modelValue: false });
    expect(wrapper.find("input").element.checked).toBe(false);
  });

  it("checkbox is checked when modelValue is true", () => {
    const wrapper = mountSwitch({ modelValue: true });
    expect(wrapper.find("input").element.checked).toBe(true);
  });

  it("shows labelOffText when modelValue is false", () => {
    const wrapper = mountSwitch({ modelValue: false, labelOffText: "Disabled" });
    expect(wrapper.find(".toggle-text").text()).toBe("Disabled");
  });

  it("shows labelOnText when modelValue is true", () => {
    const wrapper = mountSwitch({ modelValue: true, labelOnText: "Enabled" });
    expect(wrapper.find(".toggle-text").text()).toBe("Enabled");
  });

  it("defaults to 'Off' / 'On' labels", () => {
    expect(mountSwitch({ modelValue: false }).find(".toggle-text").text()).toBe("Off");
    expect(mountSwitch({ modelValue: true }).find(".toggle-text").text()).toBe("On");
  });
});

describe("Switch — reactive update", () => {
  it("checkbox updates when modelValue prop changes after mount", async () => {
    const wrapper = mountSwitch({ modelValue: false });
    expect(wrapper.find("input").element.checked).toBe(false);
    await wrapper.setProps({ modelValue: true });
    expect(wrapper.find("input").element.checked).toBe(true);
  });
});

describe("Switch — emit", () => {
  it("emits update:modelValue with true when checked", async () => {
    const wrapper = mountSwitch({ modelValue: false });
    const input = wrapper.find("input");
    input.element.checked = true;
    await input.trigger("change");
    expect(wrapper.emitted("update:modelValue")[0][0]).toBe(true);
  });

  it("emits update:modelValue with false when unchecked", async () => {
    const wrapper = mountSwitch({ modelValue: true });
    const input = wrapper.find("input");
    input.element.checked = false;
    await input.trigger("change");
    expect(wrapper.emitted("update:modelValue")[0][0]).toBe(false);
  });
});
