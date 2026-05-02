import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import AdminDashboardProjects from "@/features/admin/components/projects/AdminDashboardProjects.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const toastError = vi.hoisted(() => vi.fn());

vi.mock("vue-toastification", () => ({
  useToast: () => ({ error: toastError }),
}));

const mockDeleteProject = vi.hoisted(() => vi.fn());
const mockFetchProjects = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

const mockProjectsStore = vi.hoisted(() => ({
  fetchProjects: mockFetchProjects,
  deleteProject: mockDeleteProject,
  projects: [],
  isLoading: false,
  totalItems: 0,
  deletingProjectId: null,
}));

vi.mock("@/features/projects/stores/projects", () => ({
  useProjectsStore: () => mockProjectsStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/dashboard", component: { template: "<div />" } },
    { path: "/admin/create-project", component: { template: "<div />" } },
    { path: "/admin/projects/:id/edit", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountDashboard = async () => {
  await router.push("/admin/dashboard");
  await router.isReady();
  const wrapper = mount(AdminDashboardProjects, {
    global: { plugins: [router] },
  });
  await flushPromises();
  return wrapper;
};

const sampleProjects = [
  { id: 1, title: "Project One", slug: "p1", tags: ["Vue"], cover_image: null },
  { id: 2, title: "Project Two", slug: "p2", tags: ["React"], cover_image: "c.jpg" },
];

beforeEach(() => {
  mockFetchProjects.mockReset();
  mockFetchProjects.mockResolvedValue(undefined);
  mockDeleteProject.mockReset();
  toastError.mockReset();
  mockProjectsStore.projects = [];
  mockProjectsStore.isLoading = false;
  mockProjectsStore.totalItems = 0;
  mockProjectsStore.deletingProjectId = null;
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — structure", () => {
  it("renders the Admin Dashboard heading", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find("h3.section-title").text()).toBe("Admin Dashboard");
  });

  it("renders the create project button", async () => {
    const wrapper = await mountDashboard();
    expect(wrapper.find("button.create-btn").exists()).toBe(true);
  });

  it("calls fetchProjects on mount", async () => {
    await mountDashboard();
    expect(mockFetchProjects).toHaveBeenCalled();
  });
});

// ─── Loading state ────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — loading state", () => {
  it("shows 'Loading…' when isLoading is true", async () => {
    mockProjectsStore.isLoading = true;
    const wrapper = await mountDashboard();
    expect(wrapper.text()).toContain("Loading");
  });
});

// ─── Empty state ──────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — empty state", () => {
  it("shows 'No projects found.' when projects list is empty", async () => {
    mockProjectsStore.projects = [];
    const wrapper = await mountDashboard();
    expect(wrapper.text()).toContain("No projects found.");
  });
});

// ─── Project cards ────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — project cards", () => {
  it("renders a card for each project", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    expect(wrapper.findAll(".project-card-admin").length).toBe(2);
  });

  it("renders project titles", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    expect(wrapper.text()).toContain("Project One");
    expect(wrapper.text()).toContain("Project Two");
  });

  it("shows 'No cover' placeholder when cover_image is null", async () => {
    mockProjectsStore.projects = [{ id: 1, title: "P", slug: "p", tags: [], cover_image: null }];
    const wrapper = await mountDashboard();
    expect(wrapper.text()).toContain("No cover");
  });

  it("renders cover image when cover_image is set", async () => {
    mockProjectsStore.projects = [{ id: 1, title: "P", slug: "p", tags: [], cover_image: "cover.jpg" }];
    const wrapper = await mountDashboard();
    expect(wrapper.find("img.cover-thumb").attributes("src")).toBe("cover.jpg");
  });
});

  it("shows 'Deleting…' and disables the delete button when deletingProjectId matches", async () => {
    mockProjectsStore.projects = sampleProjects;
    mockProjectsStore.deletingProjectId = 1;
    const wrapper = await mountDashboard();
    const firstCard = wrapper.findAll(".project-card-admin")[0];
    expect(firstCard.text()).toContain("Deleting…");
    const deleteBtn = firstCard.findAll(".card-actions button")[1];
    expect(deleteBtn.element.disabled).toBe(true);
  });

// ─── Navigation ───────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — navigation", () => {
  it("Create button navigates to /admin/create-project", async () => {
    const wrapper = await mountDashboard();
    await wrapper.find("button.create-btn").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/create-project");
  });

  it("Edit button navigates to /admin/projects/:id/edit", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    const editBtn = wrapper.findAll(".project-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Edit");
    await editBtn.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/projects/1/edit");
  });
});

// ─── Delete modal ─────────────────────────────────────────────────────────────

describe("AdminDashboardProjects — delete modal", () => {
  it("delete modal is hidden initially", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
  });

  it("clicking Delete shows the confirmation modal", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    const deleteBtn = wrapper.findAll(".project-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(true);
    expect(wrapper.text()).toContain("Project One");
  });

  it("Cancel button closes the modal without calling deleteProject", async () => {
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();
    const deleteBtn = wrapper.findAll(".project-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    await wrapper.find(".modal-actions button").trigger("click"); // Cancel
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
    expect(mockDeleteProject).not.toHaveBeenCalled();
  });

  it("Yes delete button calls store.deleteProject", async () => {
    mockDeleteProject.mockResolvedValue({ ok: true });
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();

    const deleteBtn = wrapper.findAll(".project-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    const confirmBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await confirmBtn.trigger("click");
    await flushPromises();
    expect(mockDeleteProject).toHaveBeenCalledWith(sampleProjects[0], expect.any(Object));
  });

  it("shows error toast when delete fails", async () => {
    mockDeleteProject.mockResolvedValue({ ok: false, message: "DB error" });
    mockProjectsStore.projects = sampleProjects;
    const wrapper = await mountDashboard();

    const deleteBtn = wrapper.findAll(".project-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    const confirmBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await confirmBtn.trigger("click");
    await flushPromises();
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining("DB error"));
  });
});
