import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import Cta from "@/features/beyond-code/components/Cta.vue";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { template: "<div />" } },
    { path: "/contact", component: { template: "<div />" } },
  ],
});

const mountCta = () => mount(Cta, { global: { plugins: [router] } });

describe("Cta — rendering", () => {
  it("renders the heading", () => {
    const wrapper = mountCta();
    expect(wrapper.find("h2.cta-title").text()).toBe("Let's Connect Over Shared Interests");
  });

  it("renders the description paragraph", () => {
    const wrapper = mountCta();
    expect(wrapper.find("p.cta-description").exists()).toBe(true);
    expect(wrapper.find("p.cta-description").text().length).toBeGreaterThan(10);
  });

  it("renders the 'Get In Touch' button", () => {
    const wrapper = mountCta();
    expect(wrapper.find("button.primary-button").text()).toBe("Get In Touch");
  });

  it("links to /contact", () => {
    const wrapper = mountCta();
    expect(wrapper.find("a").attributes("href")).toBe("/contact");
  });
});
