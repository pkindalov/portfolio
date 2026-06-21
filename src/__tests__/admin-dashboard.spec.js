import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import AdminDashboard from "@/features/admin/components/AdminDashboard.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const toastWarning = vi.hoisted(() => vi.fn());

vi.mock("vue-toastification", () => ({
  useToast: () => ({ warning: toastWarning }),
}));

const mockLimit = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ data: null, error: null, count: 3 })
);
const mockEq = vi.hoisted(() => vi.fn().mockReturnValue({ limit: mockLimit }));
const mockSelect = vi.hoisted(() => vi.fn().mockReturnValue({ eq: mockEq, limit: mockLimit }));
const mockFrom = vi.hoisted(() => vi.fn().mockReturnValue({ select: mockSelect }));

vi.mock("@/supabase", () => ({
  supabase: { from: mockFrom },
}));

const mockAuthStore = vi.hoisted(() => ({
  user: { id: "user-1" },
  isAdmin: true,
  initialized: true,
  init: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/features/admin/stores/auth", () => ({
  useAuthStore: () => mockAuthStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/dashboard", component: { template: "<div />" } },
    { path: "/admin/projects", component: { template: "<div />" } },
    { path: "/admin/create-project", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountDashboard = async () => {
  await router.push("/admin/dashboard");
  await router.isReady();
  const wrapper = mount(AdminDashboard, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  toastWarning.mockReset();
  mockLimit.mockResolvedValue({ data: null, error: null, count: 3 });
  mockAuthStore.user = { id: "user-1" };
  mockAuthStore.initialized = true;
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("AdminDashboard — structure", () => {
  it("renders the Admin Dashboard heading", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find("h3.section-title").text()).toBe("Admin Dashboard");
  });

  it("renders the Projects area card", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find(".area-card").exists()).toBe(true);
    expect(wrapper.find("h4.area-title").text()).toBe("Projects");
  });

  it("renders the refresh button", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find("button.icon-button").exists()).toBe(true);
  });

  it("renders the + Create button", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find("button.quick-create").exists()).toBe(true);
  });

  it("does not show an error block on clean mount", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.text()).not.toContain("Error:");
  });
});

// ─── Projects count ──────────────────────────────────────────────────────────

describe("AdminDashboard — projects count", () => {
  it("shows project count after loading", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find(".projects-count").text()).toContain("3 projects");
  });

  it("uses singular 'project' when count is 1", async () => {
    mockLimit.mockResolvedValue({ data: null, error: null, count: 1 });
    const wrapper = await mountDashboard();
    expect(wrapper.find(".projects-count").text()).toContain("1 project");
    expect(wrapper.find(".projects-count").text()).not.toContain("1 projects");
  });

  it("shows '—' when no user is present", async () => {
    mockAuthStore.user = null;
    const wrapper = await mountDashboard();
    expect(wrapper.find(".projects-count").text()).toContain("—");
  });

  it("shows '—' and warning toast when supabase returns an error", async () => {
    mockLimit.mockResolvedValue({ data: null, error: { message: "DB error" }, count: null });
    const wrapper = await mountDashboard();
    expect(wrapper.find(".projects-count").text()).toContain("—");
    expect(toastWarning).toHaveBeenCalled();
  });

  it("shows error message in the DOM when fetch fails", async () => {
    mockLimit.mockResolvedValue({ data: null, error: { message: "DB error" }, count: null });
    const wrapper = await mountDashboard();
    expect(wrapper.text()).toContain("Error:");
    expect(wrapper.text()).toContain("DB error");
  });

  it("shows '0 projects' when count is 0", async () => {
    mockLimit.mockResolvedValue({ data: null, error: null, count: 0 });
    const wrapper = await mountDashboard();
    expect(wrapper.find(".projects-count").text()).toContain("0 projects");
  });
});

// ─── Navigation ───────────────────────────────────────────────────────────────

describe("AdminDashboard — navigation", () => {
  it("clicking the area card navigates to /admin/projects", async () => {
    const wrapper = await mountDashboard();
    await wrapper.find(".area-card").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/projects");
  });

  it("clicking the + Create button navigates to /admin/create-project", async () => {
    await router.push("/admin/dashboard");
    const wrapper = await mountDashboard();
    await wrapper.find("button.quick-create").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/create-project");
  });
});

// ─── Refresh button ───────────────────────────────────────────────────────────

describe("AdminDashboard — refresh", () => {
  it("clicking the refresh button re-fetches the count", async () => {
    const wrapper = await mountDashboard();
    const callsBefore = mockLimit.mock.calls.length;
    await wrapper.find("button.icon-button").trigger("click");
    await flushPromises();
    expect(mockLimit.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it("refresh button is disabled while loading", async () => {
    let resolveCount;
    mockLimit.mockReturnValue(new Promise((res) => { resolveCount = res; }));
    await router.push("/admin/dashboard");
    await router.isReady();
    const wrapper = mount(AdminDashboard, { global: { plugins: [router] } });
    // wait one tick so loadingCount = true propagates to the DOM
    await wrapper.vm.$nextTick();
    expect(wrapper.find("button.icon-button").element.disabled).toBe(true);
    resolveCount({ data: null, error: null, count: 5 });
    await flushPromises();
  });

  it("shows 'Loading' text in the projects-count while fetching", async () => {
    let resolveCount;
    mockLimit.mockReturnValue(new Promise((res) => { resolveCount = res; }));
    await router.push("/admin/dashboard");
    await router.isReady();
    const wrapper = mount(AdminDashboard, { global: { plugins: [router] } });
    await wrapper.vm.$nextTick();
    expect(wrapper.find(".projects-count").text()).toContain("Loading");
    resolveCount({ data: null, error: null, count: 5 });
    await flushPromises();
  });
});

// ─── Visibility ───────────────────────────────────────────────────────────────

describe("AdminDashboard — visibility", () => {
  it("re-fetches count when the document becomes visible", async () => {
    const wrapper = await mountDashboard();
    vi.useFakeTimers();
    const callsBefore = mockLimit.mock.calls.length;
    document.dispatchEvent(new Event("visibilitychange"));
    vi.runAllTimers();
    await flushPromises();
    vi.useRealTimers();
    expect(mockLimit.mock.calls.length).toBeGreaterThan(callsBefore);
  });
});
