import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import CreateProjectForm from "@/features/admin/components/projects/CreateProjectForm.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("@tiptap/vue-3", () => ({
  useEditor: vi.fn(() => ({
    getHTML: () => "",
    commands: { setContent: vi.fn() },
    chain: () => ({ focus: () => ({ toggleBold: () => ({ run: vi.fn() }) }) }),
    destroy: vi.fn(),
  })),
  EditorContent: { template: "<div />" },
}));
vi.mock("@tiptap/starter-kit", () => ({ default: {} }));
vi.mock("@tiptap/extension-image", () => ({ default: {} }));
vi.mock("@tiptap/extension-link", () => ({ default: { configure: vi.fn(() => ({})) } }));
vi.mock("@tiptap/extension-placeholder", () => ({
  default: { configure: vi.fn(() => ({})) },
}));
vi.mock("dompurify", () => ({ default: { sanitize: (s) => s ?? "" } }));

const mockCreateProject = vi.hoisted(() => vi.fn());
const mockValidateField = vi.hoisted(() => vi.fn());

const mockProjectsStore = vi.hoisted(() => ({
  title: "",
  slug: "",
  description: "",
  tagsInput: "",
  isDraft: false,
  year: new Date().getFullYear(),
  categoryId: 0,
  errors: { title: "", slug: "", description: "", tagsInput: "", coverFile: "", imageFiles: "" },
  busy: false,
  errorMsg: "",
  successMsg: "",
  coverPreview: null,
  imagesPreviews: [],
  totalUnits: 0,
  completedUnits: 0,
  computedSlug: "",
  isFormValid: false,
  uploadPercent: 0,
  createProject: mockCreateProject,
  validateField: mockValidateField,
  setCoverFile: vi.fn(),
  setImageFiles: vi.fn(),
  uploadFileToStorage: vi.fn(),
}));

vi.mock("@/features/projects/stores/projects", () => ({
  useProjectsStore: () => mockProjectsStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/create-project", component: { template: "<div />" } },
    { path: "/admin/dashboard", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountForm = async () => {
  await router.push("/admin/create-project");
  await router.isReady();
  const wrapper = mount(CreateProjectForm, {
    global: {
      plugins: [router],
      stubs: {
        RichTextEditor: { template: "<div class='rich-text-stub' />" },
        BaseSwitch: { template: "<div class='switch-stub' />" },
        PickNumberByRange: { template: "<div class='pick-number-stub' />" },
        SelectCategory: { template: "<div class='select-category-stub' />" },
      },
    },
  });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  mockCreateProject.mockReset();
  mockValidateField.mockReset();
  mockProjectsStore.title = "";
  mockProjectsStore.slug = "";
  mockProjectsStore.description = "";
  mockProjectsStore.tagsInput = "";
  mockProjectsStore.errors = { title: "", slug: "", description: "", tagsInput: "", coverFile: "", imageFiles: "" };
  mockProjectsStore.busy = false;
  mockProjectsStore.errorMsg = "";
  mockProjectsStore.successMsg = "";
  mockProjectsStore.isFormValid = false;
  mockProjectsStore.coverPreview = null;
  mockProjectsStore.imagesPreviews = [];
  mockProjectsStore.totalUnits = 0;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("CreateProjectForm — structure", () => {
  it("renders the title input", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("input#title").exists()).toBe(true);
  });

  it("renders the slug input", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("input#slug").exists()).toBe(true);
  });

  it("renders the tags input", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("input#tags").exists()).toBe(true);
  });

  it("renders the Create Project button", async () => {
    const wrapper = await mountForm();
    expect(wrapper.text()).toContain("Create Project");
  });

  it("renders the Cancel button", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("button.outline-button").text()).toBe("Cancel");
  });
});

// ─── Button state ─────────────────────────────────────────────────────────────

describe("CreateProjectForm — button state", () => {
  it("Create button is disabled when isFormValid is false", async () => {
    mockProjectsStore.isFormValid = false;
    const wrapper = await mountForm();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(true);
  });

  it("Create button is enabled when isFormValid is true", async () => {
    mockProjectsStore.isFormValid = true;
    const wrapper = await mountForm();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(false);
  });

  it("Create button is disabled while busy", async () => {
    mockProjectsStore.isFormValid = true;
    mockProjectsStore.busy = true;
    const wrapper = await mountForm();
    expect(wrapper.find("button.primary-button").element.disabled).toBe(true);
  });

  it("shows 'Creating…' label while busy", async () => {
    mockProjectsStore.busy = true;
    const wrapper = await mountForm();
    expect(wrapper.text()).toContain("Creating…");
  });
});

// ─── Validation ───────────────────────────────────────────────────────────────

describe("CreateProjectForm — validation", () => {
  it("shows title error when errors.title is set", async () => {
    mockProjectsStore.errors.title = "Title is required.";
    const wrapper = await mountForm();
    expect(wrapper.find("small.error").text()).toBe("Title is required.");
  });

  it("title input has error-input class when errors.title is set", async () => {
    mockProjectsStore.errors.title = "Title is required.";
    const wrapper = await mountForm();
    expect(wrapper.find("input#title").classes()).toContain("error-input");
  });

  it("calls store.validateField('title') on title blur", async () => {
    const wrapper = await mountForm();
    await wrapper.find("input#title").trigger("blur");
    expect(mockValidateField).toHaveBeenCalledWith("title");
  });

  it("calls store.validateField('slug') on slug blur", async () => {
    const wrapper = await mountForm();
    await wrapper.find("input#slug").trigger("blur");
    expect(mockValidateField).toHaveBeenCalledWith("slug");
  });

  it("calls store.validateField('tagsInput') on tags blur", async () => {
    const wrapper = await mountForm();
    await wrapper.find("input#tags").trigger("blur");
    expect(mockValidateField).toHaveBeenCalledWith("tagsInput");
  });
});

// ─── Create submit ────────────────────────────────────────────────────────────

describe("CreateProjectForm — create", () => {
  it("calls projects.createProject when Create button is clicked", async () => {
    mockProjectsStore.isFormValid = true;
    mockCreateProject.mockResolvedValue({ ok: true });
    const wrapper = await mountForm();
    await wrapper.find("button.primary-button").trigger("click");
    await flushPromises();
    expect(mockCreateProject).toHaveBeenCalled();
  });

  it("navigates to /projects after 700ms on successful create", async () => {
    mockProjectsStore.isFormValid = true;
    mockCreateProject.mockResolvedValue({ ok: true });
    const wrapper = await mountForm();
    await wrapper.find("button.primary-button").trigger("click");
    await flushPromises();
    vi.advanceTimersByTime(700);
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/projects");
  });

  it("does not navigate when create fails", async () => {
    mockProjectsStore.isFormValid = true;
    mockCreateProject.mockResolvedValue({ ok: false, message: "Upload failed" });
    const wrapper = await mountForm();
    await wrapper.find("button.primary-button").trigger("click");
    await flushPromises();
    vi.advanceTimersByTime(700);
    await flushPromises();
    expect(router.currentRoute.value.path).not.toBe("/projects");
  });
});

// ─── Cancel ───────────────────────────────────────────────────────────────────

describe("CreateProjectForm — cancel", () => {
  it("Cancel button navigates to /admin/dashboard", async () => {
    const wrapper = await mountForm();
    await wrapper.find("button.outline-button").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/dashboard");
  });
});

// ─── Error message display ────────────────────────────────────────────────────

describe("CreateProjectForm — error/success messages", () => {
  it("shows errorMsg when store.errorMsg is set", async () => {
    mockProjectsStore.errorMsg = "Something went wrong";
    const wrapper = await mountForm();
    expect(wrapper.find("span.error").text()).toBe("Something went wrong");
  });

  it("shows successMsg when store.successMsg is set", async () => {
    mockProjectsStore.successMsg = "Project created!";
    const wrapper = await mountForm();
    expect(wrapper.find("span.success").text()).toBe("Project created!");
  });
});
