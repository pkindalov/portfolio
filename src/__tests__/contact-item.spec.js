import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import ContactItem from "@/features/contact/components/ContactItem.vue";

describe("ContactItem — rendering", () => {
  it("renders the text prop", () => {
    const wrapper = mount(ContactItem, { props: { text: "hello@example.com" } });
    expect(wrapper.find("span").text()).toBe("hello@example.com");
  });

  it("renders slotted icon content", () => {
    const wrapper = mount(ContactItem, {
      props: { text: "test" },
      slots: { icon: "<svg class='test-icon' />" },
    });
    expect(wrapper.find(".test-icon").exists()).toBe(true);
  });

  it("renders icon prop as fallback text when no slot is given", () => {
    const wrapper = mount(ContactItem, { props: { icon: "📧", text: "email" } });
    expect(wrapper.text()).toContain("📧");
  });

  it("renders empty text when neither prop is passed", () => {
    const wrapper = mount(ContactItem);
    expect(wrapper.find("span").text()).toBe("");
  });

  it("slot icon takes priority over icon prop when both are provided", () => {
    const wrapper = mount(ContactItem, {
      props: { icon: "📧", text: "email" },
      slots: { icon: "<svg class='priority-icon' />" },
    });
    expect(wrapper.find(".priority-icon").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("📧");
  });

  it("has the contact-item class on the root element", () => {
    const wrapper = mount(ContactItem, { props: { text: "test" } });
    expect(wrapper.find(".contact-item").exists()).toBe(true);
  });
});
