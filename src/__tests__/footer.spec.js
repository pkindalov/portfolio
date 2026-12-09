import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import Footer from "@/shared/components/layout/TheFooter.vue";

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

  it("renders the back-to-top button with correct aria-label", () => {
    const wrapper = mountFooter();
    const btn = wrapper.find("button.back-to-top");
    expect(btn.exists()).toBe(true);
    expect(btn.attributes("aria-label")).toBe("Back to top");
  });

  it("back-to-top button calls window.scrollTo on click", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const wrapper = mountFooter();
    await wrapper.find("button.back-to-top").trigger("click");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    scrollTo.mockRestore();
  });

  it("back-to-top button contains an SVG icon", () => {
    const wrapper = mountFooter();
    expect(wrapper.find("button.back-to-top svg").exists()).toBe(true);
  });
});
