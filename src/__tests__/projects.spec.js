import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { createRouter, createMemoryHistory } from "vue-router";
import Projects from "@/features/projects/components/ProjectsSection.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("@/assets/images/projects_default.webp", () => ({ default: "default.webp" }));

vi.mock("@/features/projects/data/projectData.js", () => ({
  default: [
    { id: 1, title: "Alpha",   slug: "alpha",   tags: ["Vue"],          year: 2023, description: "d1", img: "i1.jpg", alt: "a1" },
    { id: 2, title: "Beta",    slug: "beta",    tags: ["React"],        year: 2022, description: "d2", img: "i2.jpg", alt: "a2" },
    { id: 3, title: "Gamma",   slug: "gamma",   tags: ["Vue", "React"], year: 2021, description: "d3", img: "i3.jpg", alt: "a3" },
    { id: 4, title: "Delta",   slug: "delta",   tags: ["Angular"],      year: 2020, description: "d4", img: "i4.jpg", alt: "a4" },
    { id: 5, title: "Epsilon", slug: "epsilon", tags: ["Vue"],          year: 2019, description: "d5", img: "i5.jpg", alt: "a5" },
  ],
}));

const mockStore = vi.hoisted(() => ({
  fetchProjectsByCount: vi.fn().mockResolvedValue(undefined),
  fetchProjects: vi.fn().mockResolvedValue([]),
  featuredProjects: [
    { id: 10, title: "FeatA", slug: "feata", tags: ["Node"],   year: 2018, description: "fd1", img: "f1.jpg", alt: "fa1" },
    { id: 11, title: "FeatB", slug: "featb", tags: ["Python"], year: 2017, description: "fd2", img: "f2.jpg", alt: "fa2" },
  ],
  isLoading: false,
  loadingError: null,
}));

vi.mock("@/features/projects/stores/projects.js", () => ({
  useProjectsStore: () => mockStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/projects", component: { template: "<div />" } },
    { path: "/projects/:id", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountProjects = async (query = {}) => {
  await router.push({ path: "/projects", query });
  await router.isReady();
  const wrapper = mount(Projects, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
};

const cardTitles = (wrapper) =>
  wrapper.findAll("h3.project-title").map((h) => h.text());

const tagSelect = (wrapper) =>
  wrapper.findAll(".filter-sort-controls select")[0];

const yearSelect = (wrapper) =>
  wrapper.findAll(".filter-sort-controls select")[1];

const sortSelect = (wrapper) =>
  wrapper.findAll(".filter-sort-controls select")[2];

beforeEach(() => {
  mockStore.fetchProjectsByCount.mockReset();
  mockStore.fetchProjectsByCount.mockResolvedValue(undefined);
  mockStore.fetchProjects.mockReset();
  mockStore.fetchProjects.mockResolvedValue([]);
});

// ─── Default render ───────────────────────────────────────────────────────────

describe("Projects — default render", () => {
  it("renders 3 project cards on page 1 (projectsPerPage = 3)", async () => {
    const wrapper = await mountProjects();
    expect(cardTitles(wrapper).length).toBe(3);
  });

  it("shows Alpha, Beta, Gamma on the first page (default sort: newest)", async () => {
    const wrapper = await mountProjects();
    const titles = cardTitles(wrapper);
    expect(titles).toContain("Alpha");
    expect(titles).toContain("Beta");
    expect(titles).toContain("Gamma");
  });

  it("calls fetchProjectsByCount on mount", async () => {
    await mountProjects();
    expect(mockStore.fetchProjectsByCount).toHaveBeenCalled();
  });

  it("renders FilterSort controls", async () => {
    const wrapper = await mountProjects();
    expect(wrapper.find(".filter-sort-controls").exists()).toBe(true);
  });
});

// ─── Tag filter ───────────────────────────────────────────────────────────────

describe("Projects — tag filter", () => {
  it("shows only Vue-tagged projects when Vue is selected", async () => {
    const wrapper = await mountProjects();
    await tagSelect(wrapper).setValue("Vue");
    await nextTick();
    const titles = cardTitles(wrapper);
    expect(titles).toContain("Alpha");
    expect(titles).toContain("Gamma");
    expect(titles).toContain("Epsilon");
    expect(titles).not.toContain("Beta");
    expect(titles).not.toContain("Delta");
  });

  it("shows only React-tagged projects when React is selected", async () => {
    const wrapper = await mountProjects();
    await tagSelect(wrapper).setValue("React");
    await nextTick();
    const titles = cardTitles(wrapper);
    expect(titles).toContain("Beta");
    expect(titles).toContain("Gamma");
    expect(titles).not.toContain("Alpha");
  });

  it("tag filter updates URL query param", async () => {
    const wrapper = await mountProjects();
    await tagSelect(wrapper).setValue("Angular");
    await flushPromises();
    expect(router.currentRoute.value.query.tag).toBe("Angular");
  });
});

// ─── Year filter ─────────────────────────────────────────────────────────────

describe("Projects — year filter", () => {
  it("shows only projects from 2023 when that year is selected", async () => {
    const wrapper = await mountProjects();
    await yearSelect(wrapper).setValue("2023");
    await nextTick();
    const titles = cardTitles(wrapper);
    expect(titles).toContain("Alpha");
    expect(titles).not.toContain("Beta");
  });
});

// ─── Sort ─────────────────────────────────────────────────────────────────────

describe("Projects — sort", () => {
  it("title_asc puts Alpha first", async () => {
    const wrapper = await mountProjects();
    await sortSelect(wrapper).setValue("title_asc");
    await nextTick();
    expect(cardTitles(wrapper)[0]).toBe("Alpha");
  });

  it("title_desc puts Gamma first on page 1 (alphabetically last = desc-sorted first)", async () => {
    const wrapper = await mountProjects();
    await sortSelect(wrapper).setValue("title_desc");
    await nextTick();
    // sorted desc: Gamma > FeatB > FeatA > Epsilon > Delta > Beta > Alpha
    expect(cardTitles(wrapper)[0]).toBe("Gamma");
  });

  it("created_asc puts oldest project first", async () => {
    const wrapper = await mountProjects();
    await sortSelect(wrapper).setValue("created_asc");
    await nextTick();
    // oldest year first: FeatB(2017), FeatA(2018), Epsilon(2019)
    expect(cardTitles(wrapper)[0]).toBe("FeatB");
  });
});

// ─── Filter clear ─────────────────────────────────────────────────────────────

describe("Projects — filter clear", () => {
  it("clearing tag filter restores all projects", async () => {
    const wrapper = await mountProjects();
    await tagSelect(wrapper).setValue("Angular");
    await nextTick();
    expect(cardTitles(wrapper).length).toBe(1); // only Delta

    await wrapper.find(".clear-button").trigger("click");
    await nextTick();
    expect(cardTitles(wrapper).length).toBe(3); // back to page-1 default
  });
});

// ─── Pagination ───────────────────────────────────────────────────────────────

describe("Projects — pagination", () => {
  it("Next button shows a different set of cards", async () => {
    const wrapper = await mountProjects();
    const page1 = [...cardTitles(wrapper)];

    const nextBtn = wrapper
      .find(".pagination-controls")
      .findAll("button")
      .find((b) => b.text() === "Next");
    await nextBtn.trigger("click");
    await nextTick();

    const page2 = cardTitles(wrapper);
    expect(page2).not.toEqual(page1);
  });

  it("URL page query updates when Next is clicked", async () => {
    const wrapper = await mountProjects();
    const nextBtn = wrapper
      .find(".pagination-controls")
      .findAll("button")
      .find((b) => b.text() === "Next");
    await nextBtn.trigger("click");
    await flushPromises();
    expect(Number(router.currentRoute.value.query.page)).toBe(2);
  });

  it("initialises to page from URL query", async () => {
    const wrapper = await mountProjects({ page: "2" });
    // page 2 should not show Alpha (which is on page 1)
    expect(cardTitles(wrapper)).not.toContain("Alpha");
  });
});

// ─── URL query init ───────────────────────────────────────────────────────────

describe("Projects — URL query initialisation", () => {
  it("initialises tag filter from URL query", async () => {
    const wrapper = await mountProjects({ tag: "Vue" });
    const titles = cardTitles(wrapper);
    expect(titles).toContain("Alpha");
    expect(titles).not.toContain("Beta");
  });
});
