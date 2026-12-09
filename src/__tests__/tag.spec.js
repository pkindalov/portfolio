import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import Tag from "@/shared/components/ui/BaseTag.vue";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
  ],
});

const mountTag = (props = {}, slots = {}) =>
  mount(Tag, { props, slots, global: { plugins: [router] } });

// ─── Without `to` prop ───────────────────────────────────────────────────────

describe("Tag — without `to` prop", () => {
  it("renders a <span> with class tag", () => {
    const wrapper = mountTag();
    expect(wrapper.find("span.tag").exists()).toBe(true);
  });

  it("does not render a router-link", () => {
    const wrapper = mountTag();
    expect(wrapper.find("a.tag").exists()).toBe(false);
  });

  it("renders slot content", () => {
    const wrapper = mountTag({}, { default: "Vue" });
    expect(wrapper.text()).toBe("Vue");
  });

  it("applies classNameStr alongside tag class", () => {
    const wrapper = mountTag({ classNameStr: "highlight" });
    expect(wrapper.find("span").classes()).toContain("highlight");
    expect(wrapper.find("span").classes()).toContain("tag");
  });
});

// ─── With `to` prop ──────────────────────────────────────────────────────────

describe("Tag — with `to` prop", () => {
  it("renders an anchor link with class tag", () => {
    const wrapper = mountTag({ to: "/projects" });
    expect(wrapper.find("a.tag").exists()).toBe(true);
  });

  it("does not render a span", () => {
    const wrapper = mountTag({ to: "/projects" });
    expect(wrapper.find("span.tag").exists()).toBe(false);
  });

  it("renders slot content inside the link", () => {
    const wrapper = mountTag({ to: "/projects" }, { default: "React" });
    expect(wrapper.text()).toBe("React");
  });

  it("applies classNameStr to the link", () => {
    const wrapper = mountTag({ to: "/projects", classNameStr: "active-tag" });
    expect(wrapper.find("a").classes()).toContain("active-tag");
  });

  it("accepts an object as the `to` prop", () => {
    const wrapper = mountTag({ to: { path: "/projects", query: { tag: "Vue" } } });
    expect(wrapper.find("a.tag").exists()).toBe(true);
  });

  it("object `to` prop resolves to the correct href", async () => {
    await router.isReady();
    const wrapper = mountTag({ to: { path: "/projects", query: { tag: "Vue" } } });
    expect(wrapper.find("a.tag").attributes("href")).toBe("/projects?tag=Vue");
  });
});
