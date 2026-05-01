import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import Footer from "@/shared/components/layout/Footer.vue";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/", component: { template: "<div />" } }],
});

const mountFooter = () => mount(Footer, { global: { plugins: [router] } });

describe("Footer — structure", () => {
  it("renders a <footer> element", () => {
    const wrapper = mountFooter();
    expect(wrapper.find("footer.footer").exists()).toBe(true);
  });

  it("displays the copyright notice", () => {
    const wrapper = mountFooter();
    expect(wrapper.find("footer").text()).toContain("Panayot Kindalov");
  });

  it("renders the back-to-top link with correct aria-label", () => {
    const wrapper = mountFooter();
    const link = wrapper.find("a.back-to-top");
    expect(link.exists()).toBe(true);
    expect(link.attributes("aria-label")).toBe("Back to top");
  });

  it("back-to-top link points to /#home", () => {
    const wrapper = mountFooter();
    expect(wrapper.find("a.back-to-top").attributes("href")).toBe("/#home");
  });

  it("back-to-top link contains an SVG icon", () => {
    const wrapper = mountFooter();
    expect(wrapper.find("a.back-to-top svg").exists()).toBe(true);
  });
});
