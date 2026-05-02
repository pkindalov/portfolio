import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import AdminCreateCategoryForm from "@/features/admin/components/projects/categories/AdminCreateCategoryForm.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock("dompurify", () => ({
  default: { sanitize: (s) => s ?? "" },
}));

const mockAuth = vi.hoisted(() => ({
  isAdmin: true,
  initialized: true,
  init: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/features/admin/stores/auth", () => ({
  useAuthStore: () => mockAuth,
}));

const mockFetchAll = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockCreate = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());
const mockRemove = vi.hoisted(() => vi.fn());

const mockCategoriesStore = vi.hoisted(() => ({
  fetchAll: mockFetchAll,
  create: mockCreate,
  update: mockUpdate,
  remove: mockRemove,
  categories: [],
  page: 1,
  perPage: 10,
  totalPages: 1,
  total: 0,
  from: 0,
  to: 0,
  goToPage: vi.fn(),
  setPerPage: vi.fn(),
}));

vi.mock("@/features/projects/stores/categories", () => ({
  useCategoriesStore: () => mockCategoriesStore,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", name: "Home", component: { template: "<div />" } },
    { path: "/admin/categories", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountForm = async () => {
  await router.push("/admin/categories");
  await router.isReady();
  const wrapper = mount(AdminCreateCategoryForm, {
    global: { plugins: [router] },
  });
  await flushPromises();
  return wrapper;
};

const sampleCategories = [
  { id: 1, name: "Web Dev", description: "Web stuff" },
  { id: 2, name: "Open Source", description: "OS stuff" },
];

beforeEach(() => {
  mockFetchAll.mockReset();
  mockFetchAll.mockResolvedValue(undefined);
  mockCreate.mockReset();
  mockUpdate.mockReset();
  mockRemove.mockReset();
  mockAuth.isAdmin = true;
  mockAuth.initialized = true;
  mockCategoriesStore.categories = [];
  mockCategoriesStore.total = 0;
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("AdminCreateCategoryForm — structure", () => {
  it("renders the heading", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("h1").text()).toBe("Create Project Category");
  });

  it("renders name and description inputs", async () => {
    const wrapper = await mountForm();
    const inputs = wrapper.findAll("input[type='text']");
    expect(inputs.length).toBeGreaterThanOrEqual(2);
  });

  it("submit button is disabled when name is empty", async () => {
    const wrapper = await mountForm();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });

  it("submit button is enabled when name is non-empty", async () => {
    const wrapper = await mountForm();
    await wrapper.findAll("input[type='text']")[0].setValue("My Category");
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(false);
  });
});

// ─── Mount behaviour ─────────────────────────────────────────────────────────

describe("AdminCreateCategoryForm — mount", () => {
  it("calls categoriesStore.fetchAll on mount", async () => {
    await mountForm();
    expect(mockFetchAll).toHaveBeenCalled();
  });

  it("redirects to Home when user is not admin", async () => {
    mockAuth.isAdmin = false;
    await mountForm();
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("Home");
  });
});

// ─── Submit ──────────────────────────────────────────────────────────────────

describe("AdminCreateCategoryForm — submit", () => {
  it("shows 'Name required.' when submitting with empty name", async () => {
    const wrapper = await mountForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Name required.");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("calls categoriesStore.create with the name and description", async () => {
    mockCreate.mockResolvedValue({ data: { name: "New Cat" }, error: null });
    const wrapper = await mountForm();
    const inputs = wrapper.findAll("input[type='text']");
    await inputs[0].setValue("New Cat");
    await inputs[1].setValue("Some description");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(mockCreate).toHaveBeenCalledWith({ name: "New Cat", description: "Some description" });
  });

  it("shows success message after successful create", async () => {
    mockCreate.mockResolvedValue({ data: { name: "New Cat" }, error: null });
    const wrapper = await mountForm();
    await wrapper.findAll("input[type='text']")[0].setValue("New Cat");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Category created");
  });

  it("shows error message when create returns an error", async () => {
    mockCreate.mockResolvedValue({ data: null, error: { message: "Duplicate name" } });
    const wrapper = await mountForm();
    await wrapper.findAll("input[type='text']")[0].setValue("Dup");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Duplicate name");
  });

  it("clears the name field after successful create", async () => {
    mockCreate.mockResolvedValue({ data: { name: "New Cat" }, error: null });
    const wrapper = await mountForm();
    const nameInput = wrapper.findAll("input[type='text']")[0];
    await nameInput.setValue("New Cat");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(nameInput.element.value).toBe("");
  });

  it("Reset button clears the form", async () => {
    const wrapper = await mountForm();
    const nameInput = wrapper.findAll("input[type='text']")[0];
    await nameInput.setValue("Something");
    await wrapper.find("button.muted").trigger("click");
    expect(nameInput.element.value).toBe("");
  });
});

// ─── Edit flow ────────────────────────────────────────────────────────────────

describe("AdminCreateCategoryForm — edit flow", () => {
  it("clicking Edit shows edit inputs for that category", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const editBtn = wrapper.findAll("button.small").find((b) => b.text() === "Edit");
    await editBtn.trigger("click");
    const editInputs = wrapper.findAll("input.edit-input");
    expect(editInputs.length).toBeGreaterThanOrEqual(1);
  });

  it("clicking Edit pre-populates inputs with the existing category name", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const editBtn = wrapper.findAll("button.small").find((b) => b.text() === "Edit");
    await editBtn.trigger("click");
    expect(wrapper.findAll("input.edit-input")[0].element.value).toBe("Web Dev");
  });

  it("Cancel edit button hides the edit inputs", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const editBtn = wrapper.findAll("button.small").find((b) => b.text() === "Edit");
    await editBtn.trigger("click");

    const cancelBtn = wrapper.findAll("button").find((b) => b.text() === "Cancel");
    await cancelBtn.trigger("click");
    expect(wrapper.findAll("input.edit-input").length).toBe(0);
  });

  it("shows row error when update returns an error", async () => {
    mockUpdate.mockResolvedValue({ data: null, error: { message: "Conflict" } });
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const editBtn = wrapper.findAll("button.small").find((b) => b.text() === "Edit");
    await editBtn.trigger("click");
    const saveBtn = wrapper.findAll("button.small").find((b) => b.text() === "Save");
    await saveBtn.trigger("click");
    await flushPromises();
    expect(wrapper.find(".row-error").exists()).toBe(true);
    expect(wrapper.find(".row-error").text()).toContain("Conflict");
  });

  it("Save button calls categoriesStore.update", async () => {
    mockUpdate.mockResolvedValue({ data: {}, error: null });
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const editBtn = wrapper.findAll("button.small").find((b) => b.text() === "Edit");
    await editBtn.trigger("click");

    const saveBtn = wrapper.findAll("button.small").find((b) => b.text() === "Save");
    await saveBtn.trigger("click");
    await flushPromises();
    expect(mockUpdate).toHaveBeenCalled();
  });
});

// ─── Delete flow ──────────────────────────────────────────────────────────────

describe("AdminCreateCategoryForm — delete flow", () => {
  it("clicking Delete shows the confirmation modal", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    const deleteBtn = wrapper.findAll("button.small.danger").find((b) =>
      b.text() === "Delete"
    );
    await deleteBtn.trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(true);
    expect(wrapper.text()).toContain("Web Dev");
  });

  it("Cancel in modal closes it without deleting", async () => {
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    await wrapper.findAll("button.small.danger").find((b) => b.text() === "Delete")
      .trigger("click");

    const cancelBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text() === "Cancel"
    );
    await cancelBtn.trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it("confirming delete calls categoriesStore.remove", async () => {
    mockRemove.mockResolvedValue({ data: {}, error: null });
    mockCategoriesStore.categories = sampleCategories;
    const wrapper = await mountForm();
    await wrapper.findAll("button.small.danger").find((b) => b.text() === "Delete")
      .trigger("click");

    const yesBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await yesBtn.trigger("click");
    await flushPromises();
    expect(mockRemove).toHaveBeenCalledWith(1);
  });
});
