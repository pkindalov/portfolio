import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { nextTick } from "vue";
import TheNavigation from "@/shared/components/layout/TheNavigation.vue";

// ─── Auth mock ───────────────────────────────────────────────────────────────

const mockAuth = vi.hoisted(() => ({
  isAdmin: false,
  profile: null,
  user: null,
  signOut: vi.fn(),
}));

vi.mock("@/features/admin/stores/auth", () => ({
  useAuthStore: () => mockAuth,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", name: "Home", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
    { path: "/skills", component: { template: "<div />" } },
    { path: "/current-focus", component: { template: "<div />" } },
    { path: "/about", component: { template: "<div />" } },
    { path: "/cv", component: { template: "<div />" } },
    { path: "/beyond-code", component: { template: "<div />" } },
    { path: "/contact", component: { template: "<div />" } },
    { path: "/admin/dashboard", component: { template: "<div />" } },
    { path: "/admin/create-category", component: { template: "<div />" } },
  ],
});

// ─── Mount helper ────────────────────────────────────────────────────────────

let wrapper;
const mountNav = () =>
  (wrapper = mount(TheNavigation, { attachTo: document.body, global: { plugins: [router] } }));

// ─── Lifecycle ───────────────────────────────────────────────────────────────

beforeEach(async () => {
  mockAuth.isAdmin = false;
  mockAuth.profile = null;
  mockAuth.user = null;
  mockAuth.signOut.mockReset();
  await router.push("/");
  await router.isReady();
});

afterEach(() => {
  wrapper?.unmount();
  Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("Navigation — structure", () => {
  it("renders logo link pointing to /", () => {
    mountNav();
    const logo = wrapper.find("a.logo");
    expect(logo.exists()).toBe(true);
    expect(logo.attributes("href")).toBe("/");
  });

  it("renders all 7 public nav links", () => {
    mountNav();
    const texts = wrapper.findAll("a.nav-link").map((a) => a.text().trim());
    expect(texts).toContain("Projects");
    expect(texts).toContain("Skills");
    expect(texts).toContain("Current Focus");
    expect(texts).toContain("About");
    expect(texts).toContain("CV");
    expect(texts).toContain("Beyond Code");
    expect(texts).toContain("Contact");
  });

  it("renders Get in Touch CTA button", () => {
    mountNav();
    expect(wrapper.find("button.cta-button").text()).toBe("Get in Touch");
  });

  it("renders mobile menu button with correct aria-label", () => {
    mountNav();
    expect(wrapper.find("button.mobile-menu-button").attributes("aria-label")).toBe("Toggle menu");
  });
});

// ─── isActiveRoute ───────────────────────────────────────────────────────────

describe("Navigation — isActiveRoute", () => {
  it("adds active class to the matched nav link", async () => {
    await router.push("/projects");
    mountNav();
    const link = wrapper.findAll("a.nav-link").find((a) => a.text().includes("Projects"));
    expect(link.classes()).toContain("active");
  });

  it("does not add active class to non-matching links", async () => {
    await router.push("/projects");
    mountNav();
    const link = wrapper.findAll("a.nav-link").find((a) => a.text().includes("Skills"));
    expect(link.classes()).not.toContain("active");
  });

  it("wildcard prefix matches admin sub-routes", async () => {
    mockAuth.isAdmin = true;
    await router.push("/admin/dashboard");
    mountNav();
    const sublink = wrapper.findAll("a.mobile-nav-sublink").find((a) =>
      a.text().includes("Admin Dashboard")
    );
    expect(sublink.classes()).toContain("active");
  });
});

// ─── Mobile menu ─────────────────────────────────────────────────────────────

describe("Navigation — mobile menu", () => {
  it("opens mobile menu on hamburger click", async () => {
    mountNav();
    await wrapper.find("button.mobile-menu-button").trigger("click");
    expect(wrapper.find(".mobile-menu").classes()).toContain("active");
  });

  it("closes mobile menu on second hamburger click", async () => {
    mountNav();
    await wrapper.find("button.mobile-menu-button").trigger("click");
    await wrapper.find("button.mobile-menu-button").trigger("click");
    expect(wrapper.find(".mobile-menu").classes()).not.toContain("active");
  });

  it("closes mobile menu when overlay is clicked", async () => {
    mountNav();
    await wrapper.find("button.mobile-menu-button").trigger("click");
    await wrapper.find(".menu-overlay").trigger("click");
    expect(wrapper.find(".mobile-menu").classes()).not.toContain("active");
  });

  it("closes mobile menu on Escape key", async () => {
    mountNav();
    await wrapper.find("button.mobile-menu-button").trigger("click");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(wrapper.find(".mobile-menu").classes()).not.toContain("active");
  });

  it("closing menu resets mobile admin submenu state", async () => {
    mockAuth.isAdmin = true;
    mountNav();
    await wrapper.find("button.mobile-menu-button").trigger("click");
    await wrapper.find("button.mobile-admin-toggle").trigger("click");
    // close menu — should reset mobileAdminOpen
    await wrapper.find("button.mobile-menu-button").trigger("click");
    // reopen menu — mobile admin children should be hidden
    await wrapper.find("button.mobile-menu-button").trigger("click");
    expect(wrapper.find(".mobile-admin-children").isVisible()).toBe(false);
  });
});

// ─── Admin: non-admin ────────────────────────────────────────────────────────

describe("Navigation — admin: non-admin user", () => {
  it("does not render desktop admin dropdown", () => {
    mountNav();
    expect(wrapper.find(".admin-dropdown").exists()).toBe(false);
  });

  it("does not render mobile admin section", () => {
    mountNav();
    expect(wrapper.find(".mobile-admin-section").exists()).toBe(false);
  });
});

// ─── Admin: admin user ───────────────────────────────────────────────────────

describe("Navigation — admin: admin user", () => {
  beforeEach(() => {
    mockAuth.isAdmin = true;
  });

  it("renders the desktop admin dropdown", () => {
    mountNav();
    expect(wrapper.find(".admin-dropdown").exists()).toBe(true);
  });

  it("shows profile full_name as display name", () => {
    mockAuth.profile = { full_name: "Panayot Kindalov" };
    mountNav();
    expect(wrapper.find(".admin-dropdown").text()).toContain("Panayot Kindalov");
  });

  it("falls back to user email when no full_name", () => {
    mockAuth.profile = null;
    mockAuth.user = { email: "admin@example.com" };
    mountNav();
    expect(wrapper.find(".admin-dropdown").text()).toContain("admin@example.com");
  });

  it("falls back to 'Admin' when no profile or user", () => {
    mockAuth.profile = null;
    mockAuth.user = null;
    mountNav();
    expect(wrapper.find(".admin-dropdown").text()).toContain("Admin");
  });

  it("clicking the dropdown opens it", async () => {
    mountNav();
    await wrapper.find(".admin-dropdown").trigger("click");
    expect(wrapper.find(".dropdown-menu").isVisible()).toBe(true);
  });

  it("clicking the dropdown twice closes it", async () => {
    mountNav();
    await wrapper.find(".admin-dropdown").trigger("click");
    await wrapper.find(".admin-dropdown").trigger("click");
    expect(wrapper.find(".dropdown-menu").isVisible()).toBe(false);
  });

  it("clicking outside closes the dropdown", async () => {
    mountNav();
    await wrapper.find(".admin-dropdown").trigger("click");
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    outside.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(wrapper.find(".dropdown-menu").isVisible()).toBe(false);
    outside.remove();
  });

  it("renders the mobile admin section", () => {
    mountNav();
    expect(wrapper.find(".mobile-admin-section").exists()).toBe(true);
  });

  it("mobile admin toggle reveals sublinks", async () => {
    mountNav();
    expect(wrapper.find(".mobile-admin-children").isVisible()).toBe(false);
    await wrapper.find("button.mobile-admin-toggle").trigger("click");
    expect(wrapper.find(".mobile-admin-children").isVisible()).toBe(true);
  });
});

// ─── Scroll ──────────────────────────────────────────────────────────────────

describe("Navigation — scroll", () => {
  it("adds scrolled class when window.scrollY > 50", async () => {
    Object.defineProperty(window, "scrollY", { value: 51, writable: true, configurable: true });
    mountNav();
    window.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.find("header.navbar").classes()).toContain("scrolled");
  });

  it("no scrolled class when window.scrollY is 0", () => {
    mountNav();
    expect(wrapper.find("header.navbar").classes()).not.toContain("scrolled");
  });
});

// ─── exitAdmin ───────────────────────────────────────────────────────────────

describe("Navigation — exitAdmin", () => {
  it("calls signOut and redirects to Home", async () => {
    mockAuth.isAdmin = true;
    mockAuth.signOut.mockResolvedValue(undefined);
    mountNav();
    await wrapper.find(".admin-dropdown").trigger("click");
    await wrapper.find("button.dropdown-menu__btn-link--admin").trigger("click");
    await flushPromises();
    expect(mockAuth.signOut).toHaveBeenCalledOnce();
    expect(router.currentRoute.value.name).toBe("Home");
  });
});
