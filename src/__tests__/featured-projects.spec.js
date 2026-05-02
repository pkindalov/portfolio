import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import FeaturedProjects from "@/features/projects/components/FeaturedProjects.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("@/assets/images/projects_default.webp", () => ({ default: "default.webp" }));

vi.mock("@/features/projects/data/projectData.js", () => ({
  default: [
    { id: 1, title: "Static A", slug: "sa", tags: ["Vue"],   year: 2023, description: "d1", img: "i1.jpg", alt: "a1" },
    { id: 2, title: "Static B", slug: "sb", tags: ["React"], year: 2022, description: "d2", img: "i2.jpg", alt: "a2" },
    { id: 3, title: "Static C", slug: "sc", tags: ["JS"],    year: 2021, description: "d3", img: "i3.jpg", alt: "a3" },
    { id: 4, title: "Static D", slug: "sd", tags: ["CSS"],   year: 2020, description: "d4", img: "i4.jpg", alt: "a4" },
  ],
}));

const mockFetchByCount = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockStore = vi.hoisted(() => ({
  fetchProjectsByCount: mockFetchByCount,
  featuredProjects: [],
}));

vi.mock("@/features/projects/stores/projects.js", () => ({
  useProjectsStore: () => mockStore,
}));

vi.mock("@/shared/utils/common.js", () => ({
  stripPreCodeTagsKeepContent: (s) => s ?? "",
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
    { path: "/projects/:id", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountComponent = async () => {
  await router.push("/");
  await router.isReady();
  const wrapper = mount(FeaturedProjects, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  mockFetchByCount.mockReset();
  mockFetchByCount.mockResolvedValue(undefined);
  mockStore.featuredProjects = [];
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("FeaturedProjects — structure", () => {
  it("renders the 'Featured Projects' heading", async () => {
    const wrapper = await mountComponent();
    expect(wrapper.find("h2.section-title").text()).toBe("Featured Projects");
  });

  it("renders a 'View All Projects' link pointing to /projects", async () => {
    const wrapper = await mountComponent();
    expect(wrapper.find("a[href='/projects']").exists()).toBe(true);
  });
});

// ─── Fallback to static data ──────────────────────────────────────────────────

describe("FeaturedProjects — fallback", () => {
  it("falls back to first 3 items from projectData when store is empty", async () => {
    const wrapper = await mountComponent();
    const titles = wrapper.findAll("h3.project-title").map((h) => h.text());
    expect(titles.length).toBe(3);
    expect(titles).toContain("Static A");
    expect(titles).toContain("Static B");
    expect(titles).toContain("Static C");
    expect(titles).not.toContain("Static D");
  });
});

// ─── Store data ───────────────────────────────────────────────────────────────

describe("FeaturedProjects — store data", () => {
  it("renders store featured projects when store is non-empty", async () => {
    mockStore.featuredProjects = [
      { id: 10, title: "Server A", slug: "sa", tags: ["Node"], year: 2024, description: "x", img: "x.jpg", alt: "x" },
      { id: 11, title: "Server B", slug: "sb", tags: ["Go"],   year: 2023, description: "y", img: "y.jpg", alt: "y" },
    ];
    const wrapper = await mountComponent();
    const titles = wrapper.findAll("h3.project-title").map((h) => h.text());
    expect(titles).toContain("Server A");
    expect(titles).toContain("Server B");
    expect(titles).not.toContain("Static A");
  });
});

// ─── Mount behaviour ─────────────────────────────────────────────────────────

describe("FeaturedProjects — mount", () => {
  it("calls store.fetchProjectsByCount(3) on mount", async () => {
    await mountComponent();
    expect(mockFetchByCount).toHaveBeenCalledWith(3);
  });
});
