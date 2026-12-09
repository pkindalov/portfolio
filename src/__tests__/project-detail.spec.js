import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import ProjectDetail from "@/features/projects/components/ProjectDetail.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("@/assets/images/projects_default.webp", () => ({ default: "default.webp" }));

vi.mock("@/shared/utils/common.js", () => ({
  stripPreCodeTagsKeepContent: (s) => s ?? "",
}));

const mockLoadProject = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockProjectsStore = vi.hoisted(() => ({
  project: null,
  isLoading: false,
  loadingError: null,
  loadProjectByIdOrSlug: mockLoadProject,
}));

vi.mock("@/features/projects/stores/projects.js", () => ({
  useProjectsStore: () => mockProjectsStore,
}));

const mockAuthStore = vi.hoisted(() => ({
  isAdmin: false,
}));

vi.mock("@/features/admin/stores/auth.js", () => ({
  useAuthStore: () => mockAuthStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/projects", component: { template: "<div />" } },
    { path: "/projects/:id", component: { template: "<div />" } },
    { path: "/admin/projects/:id/edit", component: { template: "<div />" } },
  ],
});

// ─── Stubs ───────────────────────────────────────────────────────────────────

const globalStubs = {
  stubs: {
    BaseCarousel: { template: "<div class='carousel-stub' />" },
    DonationButtons: { template: "<div class='donation-stub' />" },
    EditorImagesManager: { template: "<div class='editor-images-stub' />" },
    BaseLightbox: { template: "<div class='lightbox-stub' />" },
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sampleProject = {
  id: 42,
  title: "My Project",
  slug: "my-project",
  description: "<p>Great project</p>",
  alt: "project image",
  cover_image: "cover.jpg",
  images: [],
  tags: ["Vue", "Node"],
  category: null,
};

const mountDetail = async (id = "42") => {
  await router.push(`/projects/${id}`);
  await router.isReady();
  const wrapper = mount(ProjectDetail, {
    global: { plugins: [router], ...globalStubs },
  });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  mockLoadProject.mockReset();
  mockLoadProject.mockResolvedValue(undefined);
  mockProjectsStore.project = null;
  mockProjectsStore.isLoading = false;
  mockProjectsStore.loadingError = null;
  mockAuthStore.isAdmin = false;
});

// ─── Loaded state ─────────────────────────────────────────────────────────────

describe("ProjectDetail — loaded", () => {
  it("renders the project title", async () => {
    mockProjectsStore.project = { ...sampleProject };
    const wrapper = await mountDetail();
    expect(wrapper.find("h1.project-title").text()).toBe("My Project");
  });

  it("renders tags", async () => {
    mockProjectsStore.project = { ...sampleProject };
    const wrapper = await mountDetail();
    expect(wrapper.text()).toContain("Vue");
    expect(wrapper.text()).toContain("Node");
  });

  it("calls loadProjectByIdOrSlug with the route id on mount", async () => {
    mockProjectsStore.project = { ...sampleProject };
    await mountDetail("42");
    expect(mockLoadProject).toHaveBeenCalledWith("42");
  });

  it("shows back link to /projects", async () => {
    mockProjectsStore.project = { ...sampleProject };
    const wrapper = await mountDetail();
    expect(wrapper.find("a.back-button[href='/projects']").exists()).toBe(true);
  });

  it("shows cover image when no project.images", async () => {
    mockProjectsStore.project = { ...sampleProject, images: [] };
    const wrapper = await mountDetail();
    expect(wrapper.find("img.project-image").exists()).toBe(true);
  });

  it("falls back to default image when cover_image is absent", async () => {
    mockProjectsStore.project = { ...sampleProject, cover_image: null, images: [] };
    const wrapper = await mountDetail();
    expect(wrapper.find("img.project-image").attributes("src")).toBe("default.webp");
  });

  it("renders Carousel when project has images", async () => {
    mockProjectsStore.project = { ...sampleProject, images: ["img1.jpg", "img2.jpg"] };
    const wrapper = await mountDetail();
    expect(wrapper.find(".carousel-stub").exists()).toBe(true);
    expect(wrapper.find("img.project-image").exists()).toBe(false);
  });
});

  it("renders no tags when project.tags is empty", async () => {
    mockProjectsStore.project = { ...sampleProject, tags: [] };
    const wrapper = await mountDetail();
    expect(wrapper.text()).not.toContain("Vue");
    expect(wrapper.text()).not.toContain("Node");
  });

// ─── Loading state ────────────────────────────────────────────────────────────

describe("ProjectDetail — loading", () => {
  it("shows 'Loading…' when isLoading is true and no project", async () => {
    mockProjectsStore.isLoading = true;
    mockProjectsStore.project = null;
    const wrapper = await mountDetail();
    expect(wrapper.text()).toContain("Loading");
  });
});

// ─── Error state ──────────────────────────────────────────────────────────────

describe("ProjectDetail — error", () => {
  it("shows the error message when loadingError is set", async () => {
    mockProjectsStore.loadingError = "Not found";
    mockProjectsStore.project = null;
    const wrapper = await mountDetail();
    expect(wrapper.text()).toContain("Not found");
  });
});

// ─── Null state ───────────────────────────────────────────────────────────────

describe("ProjectDetail — null project", () => {
  it("shows fallback link when project is null", async () => {
    mockProjectsStore.project = null;
    const wrapper = await mountDetail();
    expect(wrapper.find("a.back-button[href='/projects']").exists()).toBe(true);
  });
});

// ─── Admin-only ───────────────────────────────────────────────────────────────

describe("ProjectDetail — admin", () => {
  it("shows the Edit link for admin users", async () => {
    mockAuthStore.isAdmin = true;
    mockProjectsStore.project = { ...sampleProject };
    const wrapper = await mountDetail();
    const editLink = wrapper.findAll("a.back-button").find((a) =>
      a.text().includes("Edit")
    );
    expect(editLink).toBeTruthy();
    expect(editLink.attributes("href")).toBe("/admin/projects/42/edit");
  });

  it("hides the Edit link for non-admin users", async () => {
    mockAuthStore.isAdmin = false;
    mockProjectsStore.project = { ...sampleProject };
    const wrapper = await mountDetail();
    const editLink = wrapper.findAll("a.back-button").find((a) =>
      a.text().includes("Edit")
    );
    expect(editLink).toBeUndefined();
  });
});
