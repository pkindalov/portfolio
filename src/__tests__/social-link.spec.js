import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SocialLink from "@/features/contact/components/SocialLink.vue";

const mountLink = (props = {}, slots = {}) =>
  mount(SocialLink, { props, slots });

describe("SocialLink — rendering", () => {
  it("renders an anchor with the given href", () => {
    const wrapper = mountLink({ href: "https://github.com", ariaLabel: "GitHub" });
    expect(wrapper.find("a").attributes("href")).toBe("https://github.com");
  });

  it("sets aria-label on the anchor", () => {
    const wrapper = mountLink({ href: "#", ariaLabel: "LinkedIn" });
    expect(wrapper.find("a").attributes("aria-label")).toBe("LinkedIn");
  });

  it("opens in a new tab", () => {
    const wrapper = mountLink({ href: "#", ariaLabel: "X" });
    expect(wrapper.find("a").attributes("target")).toBe("_blank");
  });

  it("applies the social-link class", () => {
    const wrapper = mountLink({ href: "#", ariaLabel: "X" });
    expect(wrapper.find("a").classes()).toContain("social-link");
  });

  it("renders slotted icon content", () => {
    const wrapper = mountLink(
      { href: "#", ariaLabel: "X" },
      { icon: "<svg class='icon-svg' />" }
    );
    expect(wrapper.find(".icon-svg").exists()).toBe(true);
  });

  it("renders icon prop as fallback when no slot is provided", () => {
    const wrapper = mountLink({ href: "#", ariaLabel: "X", icon: "GH" });
    expect(wrapper.find("a").text()).toContain("GH");
  });

  it("renders an empty anchor when neither icon prop nor icon slot is provided", () => {
    const wrapper = mountLink({ href: "#", ariaLabel: "X" });
    expect(wrapper.find("a").text()).toBe("");
  });
});
