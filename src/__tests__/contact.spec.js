import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import Contact from "@/features/contact/components/ContactSection.vue";

vi.mock("@/features/contact/components/ContactForm.vue", () => ({
  default: { template: "<div class='contact-form-stub' />" },
}));

describe("Contact — structure", () => {
  it("renders the 'Get in Touch' heading", () => {
    const wrapper = mount(Contact);
    expect(wrapper.find("h2.section-title").text()).toBe("Get in Touch");
  });

  it("renders the ContactForm", () => {
    const wrapper = mount(Contact);
    expect(wrapper.find(".contact-form-stub").exists()).toBe(true);
  });
});

describe("Contact — contact items", () => {
  it("renders the email contact item", () => {
    const wrapper = mount(Contact);
    expect(wrapper.text()).toContain("panayotkindalov@gmail.com");
  });

  it("renders the location contact item", () => {
    const wrapper = mount(Contact);
    expect(wrapper.text()).toContain("Yambol, Bulgaria");
  });

  it("renders the phone contact item", () => {
    const wrapper = mount(Contact);
    expect(wrapper.text()).toContain("+359899346934");
  });

  it("renders three contact items", () => {
    const wrapper = mount(Contact);
    expect(wrapper.findAll(".contact-item").length).toBe(3);
  });
});

describe("Contact — social links", () => {
  it("renders two social links", () => {
    const wrapper = mount(Contact);
    expect(wrapper.findAll("a.social-link").length).toBe(2);
  });

  it("renders a GitHub social link", () => {
    const wrapper = mount(Contact);
    const hrefs = wrapper.findAll("a.social-link").map((l) => l.attributes("href"));
    expect(hrefs.some((h) => h.includes("github.com"))).toBe(true);
  });

  it("renders a LinkedIn social link", () => {
    const wrapper = mount(Contact);
    const hrefs = wrapper.findAll("a.social-link").map((l) => l.attributes("href"));
    expect(hrefs.some((h) => h.includes("linkedin.com"))).toBe(true);
  });

  it("social links have GitHub and LinkedIn aria-labels", () => {
    const wrapper = mount(Contact);
    const labels = wrapper.findAll("a.social-link").map((l) => l.attributes("aria-label"));
    expect(labels).toContain("GitHub");
    expect(labels).toContain("LinkedIn");
  });

  it("social links open in a new tab", () => {
    const wrapper = mount(Contact);
    wrapper.findAll("a.social-link").forEach((link) => {
      expect(link.attributes("target")).toBe("_blank");
    });
  });
});
