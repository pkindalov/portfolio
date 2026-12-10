import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import EditProjectForm from "@/features/admin/components/projects/EditProjectForm.vue";
import { mockSingle, mockFrom } from "./__mocks__/supabase.js";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("@/supabase.js", () => import("./__mocks__/supabase.js"));

vi.mock("dompurify", () => ({ default: { sanitize: (s) => s ?? "" } }));

vi.mock("@/shared/utils/common.js", () => ({
  stripPreCodeTagsKeepContent: (s) => s ?? "",
}));

vi.mock("vue-toastification", () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn(), info: vi.fn() }),
}));

const mockAuth = vi.hoisted(() => ({ isAdmin: true }));
vi.mock("@/features/admin/stores/auth.js", () => ({
  useAuthStore: () => mockAuth,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/projects/:id/edit", component: { template: "<div />" } },
    { path: "/admin/dashboard", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sampleProject = {
  id: 99,
  title: "Test Project",
  slug: "test-project",
  description: "<p>Hello</p>",
  tags: ["Vue", "Node"],
  isDraft: false,
  year: 2023,
  category_id: 1,
  cover_image: "https://example.com/cover.jpg",
  images: ["https://example.com/img1.jpg"],
};

const mountForm = async (id = "99") => {
  await router.push(`/admin/projects/${id}/edit`);
  await router.isReady();
  const wrapper = mount(EditProjectForm, {
    global: {
      plugins: [router],
      stubs: {
        RichTextEditor: { template: "<div class='rich-text-stub' />" },
        BaseSwitch: {
          template: "<input type='checkbox' class='switch-stub' />",
          props: ["modelValue"],
        },
        PickNumberByRange: { template: "<div class='pick-number-stub' />" },
        SelectCategory: {
          template: "<div class='select-category-stub' :data-selected='defaultSelected' />",
          props: ["defaultSelected"],
        },
        EditorImagesManager: { template: "<div class='editor-images-stub' />" },
      },
    },
  });
  return wrapper;
};

beforeEach(() => {
  mockSingle.mockReset();
  mockFrom.mockClear();
  mockAuth.isAdmin = true;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── Loading state ────────────────────────────────────────────────────────────

describe("EditProjectForm — loading state", () => {
  it("shows 'Loading project…' before fetch resolves", async () => {
    let resolvePromise;
    mockSingle.mockReturnValueOnce(
      new Promise((r) => { resolvePromise = r; })
    );
    const wrapper = await mountForm();
    expect(wrapper.text()).toContain("Loading project");
    resolvePromise({ data: sampleProject, error: null });
  });
});

// ─── Loaded state ─────────────────────────────────────────────────────────────

describe("EditProjectForm — loaded state", () => {
  it("populates the title input from fetched data", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("input#title").element.value).toBe("Test Project");
  });

  it("populates the slug input from fetched data", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("input#slug").element.value).toBe("test-project");
  });

  it("populates the tags input as comma-separated string", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("input#tags").element.value).toBe("Vue, Node");
  });

  it("shows existing cover image when cover_image is set", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("img.cover-preview").exists()).toBe(true);
  });
});

// ─── Form structure ───────────────────────────────────────────────────────────

describe("EditProjectForm — form structure", () => {
  it("renders the 'Edit Project' heading", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("h3.section-title").text()).toBe("Edit Project");
  });

  it("renders the Update Project button", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("button.primary-button").text()).toBe("Update Project");
  });

  it("Update Project button is disabled when title is empty", async () => {
    mockSingle.mockResolvedValueOnce({
      data: { ...sampleProject, title: "" },
      error: null,
    });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(true);
  });

  it("Update Project button is enabled when all required fields are valid", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(false);
  });

  it("preselects the category stored on the project", async () => {
    mockSingle.mockResolvedValueOnce({ data: { ...sampleProject, category_id: 7 }, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find(".select-category-stub").attributes("data-selected")).toBe("7");
  });

  it("Update Project button is disabled when the project has no category", async () => {
    mockSingle.mockResolvedValueOnce({ data: { ...sampleProject, category_id: null }, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(true);
  });
});

// ─── Validation ───────────────────────────────────────────────────────────────

describe("EditProjectForm — validation", () => {
  it("shows title error on blur when title is empty", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    await wrapper.find("input#title").setValue("");
    await wrapper.find("input#title").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(true);
  });
});

// ─── Mark-for-delete modal ────────────────────────────────────────────────────

describe("EditProjectForm — mark-for-delete modal", () => {
  it("modal is hidden initially", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
  });

  it("clicking Remove cover shows the confirmation modal", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    await wrapper.find("button.outline-button").trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(true);
  });

  it("Cancel button in modal closes it", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    await wrapper.find("button.outline-button").trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(true);

    await wrapper.find(".modal-actions button").trigger("click"); // Cancel
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
  });
});

  it("confirming mark-for-delete shows 'Marked for deletion' for the cover", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    await wrapper.find("button.outline-button").trigger("click"); // "Remove cover"
    const yesBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await yesBtn.trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("Marked for deletion");
  });

// ─── Cancel navigation ────────────────────────────────────────────────────────

describe("EditProjectForm — cancel", () => {
  it("Cancel button navigates to /admin/dashboard", async () => {
    mockSingle.mockResolvedValueOnce({ data: sampleProject, error: null });
    const wrapper = await mountForm();
    await flushPromises();
    const cancelBtn = wrapper.findAll("button.outline-button").find((b) =>
      b.text() === "Cancel"
    );
    await cancelBtn.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/dashboard");
  });
});
