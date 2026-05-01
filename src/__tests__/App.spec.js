import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import App from "@/App.vue";

vi.mock("@/shared/components/layout/Navigation.vue", () => ({
  default: { template: "<nav data-testid='navigation' />" },
}));

vi.mock("@/shared/components/layout/Footer.vue", () => ({
  default: { template: "<footer data-testid='footer' />" },
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/", component: { template: "<div />" } }],
});

const mountApp = () => mount(App, { global: { plugins: [router] } });

describe("App.vue — layout structure", () => {
  it("renders the skip link with correct href", () => {
    const wrapper = mountApp();
    const link = wrapper.find("a.skip-link");
    expect(link.exists()).toBe(true);
    expect(link.attributes("href")).toBe("#main-content");
  });

  it("renders Navigation", () => {
    const wrapper = mountApp();
    expect(wrapper.find("[data-testid='navigation']").exists()).toBe(true);
  });

  it("renders Footer", () => {
    const wrapper = mountApp();
    expect(wrapper.find("[data-testid='footer']").exists()).toBe(true);
  });

  it("renders a <main> element with id='main-content'", () => {
    const wrapper = mountApp();
    const main = wrapper.find("main#main-content");
    expect(main.exists()).toBe(true);
  });

  it("router-view is inside <main>", () => {
    const wrapper = mountApp();
    const main = wrapper.find("main#main-content");
    expect(main.find("div").exists()).toBe(true);
  });

  it("skip link text is 'Skip to main content'", () => {
    const wrapper = mountApp();
    expect(wrapper.find("a.skip-link").text()).toBe("Skip to main content");
  });

  it("skip link is the first element in the DOM", () => {
    const wrapper = mountApp();
    const firstChild = wrapper.element.firstElementChild;
    expect(firstChild.tagName).toBe("A");
    expect(firstChild.classList.contains("skip-link")).toBe(true);
  });
});
