import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import FormField from "@/features/contact/components/FormField.vue";

const mountField = (props = {}, slots = {}) => mount(FormField, { props, slots });

describe("FormField — structure", () => {
  it("renders a .form-group wrapper", () => {
    const wrapper = mountField({ id: "name", label: "Your Name" });
    expect(wrapper.find("div.form-group").exists()).toBe(true);
  });

  it("renders a label with the correct text", () => {
    const wrapper = mountField({ id: "name", label: "Your Name" });
    expect(wrapper.find("label.form-label").text()).toBe("Your Name");
  });

  it("label `for` attribute matches the id prop", () => {
    const wrapper = mountField({ id: "email", label: "Email" });
    expect(wrapper.find("label").attributes("for")).toBe("email");
  });

  it("renders slot content inside the form group", () => {
    const wrapper = mountField(
      { id: "msg", label: "Message" },
      { default: "<textarea id='msg'></textarea>" }
    );
    expect(wrapper.find("textarea").exists()).toBe(true);
  });

  it("renders multiple slotted elements", () => {
    const wrapper = mountField(
      { id: "name", label: "Name" },
      { default: "<input id='name' /><small class='hint'>Optional</small>" }
    );
    expect(wrapper.find("input").exists()).toBe(true);
    expect(wrapper.find("small.hint").exists()).toBe(true);
  });

  it("label appears before slot content in the DOM", () => {
    const wrapper = mountField(
      { id: "name", label: "Name" },
      { default: "<input id='name' />" }
    );
    const children = Array.from(wrapper.find(".form-group").element.children);
    expect(children[0].tagName.toLowerCase()).toBe("label");
    expect(children[1].tagName.toLowerCase()).toBe("input");
  });
});
