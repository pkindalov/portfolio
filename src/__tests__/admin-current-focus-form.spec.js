import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia } from "pinia";
import AdminCurrentFocusForm from "@/features/admin/components/current-focus/AdminCurrentFocusForm.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("vue-toastification", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

const mockCreateFocus = vi.hoisted(() => vi.fn());
const mockUpdateFocus = vi.hoisted(() => vi.fn());
const mockFetchFocusById = vi.hoisted(() => vi.fn());
const mockResetForm = vi.hoisted(() => vi.fn());
const mockValidateField = vi.hoisted(() => vi.fn());
const mockSetImageFile = vi.hoisted(() => vi.fn());

const mockStore = vi.hoisted(() => ({
  title: "",
  description: "",
  progress: 0,
  status: "active",
  imageFile: null,
  imagePreview: null,
  isBusy: false,
  isLoading: false,
  isFormValid: true,
  errors: { title: "", description: "", progress: "", imageFile: "" },
  createFocus: mockCreateFocus,
  updateFocus: mockUpdateFocus,
  fetchFocusById: mockFetchFocusById,
  resetForm: mockResetForm,
  validateField: mockValidateField,
  setImageFile: mockSetImageFile,
}));

vi.mock("@/features/current-focus/stores/currentFocus.js", () => ({
  useCurrentFocusStore: () => mockStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/current-focus", component: { template: "<div />" } },
    { path: "/admin/current-focus/create", component: { template: "<div />" } },
    { path: "/admin/current-focus/:id/edit", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountCreateForm = async () => {
  await router.push("/admin/current-focus/create");
  await router.isReady();
  const wrapper = mount(AdminCurrentFocusForm, {
    global: { plugins: [router, createPinia()] },
    props: { focusId: null },
  });
  await flushPromises();
  return wrapper;
};

const mountEditForm = async (id = "5") => {
  await router.push(`/admin/current-focus/${id}/edit`);
  await router.isReady();
  const wrapper = mount(AdminCurrentFocusForm, {
    global: { plugins: [router, createPinia()] },
    props: { focusId: id },
  });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  mockCreateFocus.mockReset();
  mockUpdateFocus.mockReset();
  mockFetchFocusById.mockReset().mockResolvedValue(null);
  mockResetForm.mockReset();
  mockValidateField.mockReset();
  mockSetImageFile.mockReset();
  mockStore.title = "";
  mockStore.description = "";
  mockStore.progress = 0;
  mockStore.status = "active";
  mockStore.imageFile = null;
  mockStore.imagePreview = null;
  mockStore.isBusy = false;
  mockStore.isLoading = false;
  mockStore.isFormValid = true;
  mockStore.errors = { title: "", description: "", progress: "", imageFile: "" };
});

// ─── Create mode ─────────────────────────────────────────────────────────────

describe("AdminCurrentFocusForm — create mode", () => {
  it("renders 'Add Focus' heading", async () => {
    const wrapper = await mountCreateForm();
    expect(wrapper.find("h3.section-title").text()).toBe("Add Focus");
  });

  it("renders title, description, progress, status, image inputs", async () => {
    const wrapper = await mountCreateForm();
    expect(wrapper.find("#focus-title").exists()).toBe(true);
    expect(wrapper.find("#focus-desc").exists()).toBe(true);
    expect(wrapper.find("#focus-progress").exists()).toBe(true);
    expect(wrapper.find("#focus-status").exists()).toBe(true);
    expect(wrapper.find("input[type='file']").exists()).toBe(true);
  });

  it("calls resetForm on mount", async () => {
    await mountCreateForm();
    expect(mockResetForm).toHaveBeenCalled();
  });

  it("does not call fetchFocusById in create mode", async () => {
    await mountCreateForm();
    expect(mockFetchFocusById).not.toHaveBeenCalled();
  });

  it("shows 'Create' on submit button", async () => {
    const wrapper = await mountCreateForm();
    const submitBtn = wrapper.find("button[type='submit']");
    expect(submitBtn.text()).toContain("Create");
  });

  it("calls createFocus on submit and navigates on success", async () => {
    mockCreateFocus.mockResolvedValue({ ok: true });
    const wrapper = await mountCreateForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(mockCreateFocus).toHaveBeenCalled();
    expect(router.currentRoute.value.path).toBe("/admin/current-focus");
  });

  it("does not navigate when createFocus returns ok: false", async () => {
    mockCreateFocus.mockResolvedValue({ ok: false, message: "validation_failed" });
    await router.push("/admin/current-focus/create");
    const wrapper = await mountCreateForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/current-focus/create");
  });

  it("submit button is disabled when isBusy is true", async () => {
    mockStore.isBusy = true;
    const wrapper = await mountCreateForm();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });

  it("submit button is disabled when isFormValid is false", async () => {
    mockStore.isFormValid = false;
    const wrapper = await mountCreateForm();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });

  it("Cancel button navigates to /admin/current-focus", async () => {
    await router.push("/admin/current-focus/create");
    const wrapper = await mountCreateForm();
    const cancelBtn = wrapper.findAll("button").find((b) => b.text() === "Cancel");
    await cancelBtn.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/current-focus");
  });
});

// ─── Edit mode ───────────────────────────────────────────────────────────────

describe("AdminCurrentFocusForm — edit mode", () => {
  it("renders 'Edit Focus' heading", async () => {
    mockFetchFocusById.mockResolvedValue({
      id: 5,
      title: "Existing",
      description: "Existing description",
      progress: 50,
      status: "paused",
      image_url: null,
    });
    const wrapper = await mountEditForm("5");
    expect(wrapper.find("h3.section-title").text()).toBe("Edit Focus");
  });

  it("calls fetchFocusById with the focusId prop", async () => {
    mockFetchFocusById.mockResolvedValue({
      id: 5, title: "T", description: "D", progress: 0, status: "active", image_url: null,
    });
    await mountEditForm("5");
    expect(mockFetchFocusById).toHaveBeenCalledWith("5");
  });

  it("shows 'Update' on submit button", async () => {
    mockFetchFocusById.mockResolvedValue({
      id: 5, title: "T", description: "D", progress: 0, status: "active", image_url: null,
    });
    const wrapper = await mountEditForm("5");
    const submitBtn = wrapper.find("button[type='submit']");
    expect(submitBtn.text()).toContain("Update");
  });

  it("calls updateFocus on submit and navigates on success", async () => {
    mockFetchFocusById.mockResolvedValue({
      id: 5, title: "T", description: "D", progress: 0, status: "active", image_url: null,
    });
    mockUpdateFocus.mockResolvedValue({ ok: true });
    const wrapper = await mountEditForm("5");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(mockUpdateFocus).toHaveBeenCalledWith("5", null, null);
    expect(router.currentRoute.value.path).toBe("/admin/current-focus");
  });

  it("shows existing image preview when image_url is set", async () => {
    mockFetchFocusById.mockResolvedValue({
      id: 5, title: "T", description: "D", progress: 0, status: "active", image_url: "https://example.com/img.jpg",
    });
    const wrapper = await mountEditForm("5");
    expect(wrapper.find("img.image-preview").attributes("src")).toBe("https://example.com/img.jpg");
  });
});

// ─── Field errors ─────────────────────────────────────────────────────────────

describe("AdminCurrentFocusForm — field errors", () => {
  it("displays title error when store.errors.title is set", async () => {
    mockStore.errors.title = "Title must be at least 3 characters.";
    const wrapper = await mountCreateForm();
    expect(wrapper.text()).toContain("Title must be at least 3 characters.");
  });

  it("displays description error when store.errors.description is set", async () => {
    mockStore.errors.description = "Description must be at least 10 characters.";
    const wrapper = await mountCreateForm();
    expect(wrapper.text()).toContain("Description must be at least 10 characters.");
  });

  it("displays image error when store.errors.imageFile is set", async () => {
    mockStore.errors.imageFile = "Image must be PNG/JPEG/WEBP.";
    const wrapper = await mountCreateForm();
    expect(wrapper.text()).toContain("Image must be PNG/JPEG/WEBP.");
  });
});
