import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import Hero from "@/features/home/components/HomeHero.vue";
import { yearsExperience } from "@/features/about/data/aboutStats.js";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
    { path: "/about", component: { template: "<div />" } },
  ],
});

const mountHero = () => mount(Hero, { global: { plugins: [router] } });

describe("Home Hero — rendering", () => {
  it("renders the 'Web Developer' tag", () => {
    const wrapper = mountHero();
    expect(wrapper.text()).toContain("Web Developer");
  });

  it("renders the shared years of experience in the description", () => {
    const wrapper = mountHero();
    expect(wrapper.find(".hero-description").text()).toContain(`${yearsExperience} years`);
  });

  it("renders the hero title", () => {
    const wrapper = mountHero();
    expect(wrapper.find("h1.hero-title").exists()).toBe(true);
  });

  it("renders 'View Projects' button", () => {
    const wrapper = mountHero();
    expect(wrapper.text()).toContain("View Projects");
  });

  it("renders 'About Me' button", () => {
    const wrapper = mountHero();
    expect(wrapper.text()).toContain("About Me");
  });

  it("View Projects link points to /projects", () => {
    const wrapper = mountHero();
    const hrefs = wrapper.findAll("a").map((a) => a.attributes("href"));
    expect(hrefs).toContain("/projects");
  });

  it("About Me link points to /about", () => {
    const wrapper = mountHero();
    const hrefs = wrapper.findAll("a").map((a) => a.attributes("href"));
    expect(hrefs).toContain("/about");
  });

  it("renders the scroll indicator", () => {
    const wrapper = mountHero();
    expect(wrapper.find(".scroll-indicator").exists()).toBe(true);
  });
});
