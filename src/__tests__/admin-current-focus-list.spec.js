import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import AdminCurrentFocusList from "@/features/admin/components/current-focus/AdminCurrentFocusList.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const toastError = vi.hoisted(() => vi.fn());

vi.mock("vue-toastification", () => ({
  useToast: () => ({ error: toastError }),
}));

const mockDeleteFocus = vi.hoisted(() => vi.fn());
const mockFetchFocusesAdmin = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

const mockStore = vi.hoisted(() => ({
  fetchFocusesAdmin: mockFetchFocusesAdmin,
  deleteFocus: mockDeleteFocus,
  focuses: [],
  isLoading: false,
  loadingError: null,
  totalItems: 0,
  deletingId: null,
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

const mountList = async () => {
  await router.push("/admin/current-focus");
  await router.isReady();
  const wrapper = mount(AdminCurrentFocusList, {
    global: { plugins: [router] },
  });
  await flushPromises();
  return wrapper;
};

const sampleFocuses = [
  { id: 1, title: "Focus One", description: "Desc one", progress: 60, status: "active", image_url: null },
  { id: 2, title: "Focus Two", description: "Desc two", progress: 100, status: "completed", image_url: "img.jpg" },
];

beforeEach(() => {
  mockFetchFocusesAdmin.mockReset().mockResolvedValue(undefined);
  mockDeleteFocus.mockReset();
  toastError.mockReset();
  mockStore.focuses = [];
  mockStore.isLoading = false;
  mockStore.loadingError = null;
  mockStore.totalItems = 0;
  mockStore.deletingId = null;
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("AdminCurrentFocusList — structure", () => {
  it("renders the heading", async () => {
    const wrapper = await mountList();
    expect(wrapper.find("h3.section-title").text()).toBe("Current Focus");
  });

  it("renders the Add focus button", async () => {
    const wrapper = await mountList();
    expect(wrapper.find("button.create-btn").exists()).toBe(true);
  });

  it("calls fetchFocusesAdmin on mount", async () => {
    await mountList();
    expect(mockFetchFocusesAdmin).toHaveBeenCalled();
  });
});

// ─── States ──────────────────────────────────────────────────────────────────

describe("AdminCurrentFocusList — states", () => {
  it("shows Loading when isLoading is true", async () => {
    mockStore.isLoading = true;
    const wrapper = await mountList();
    expect(wrapper.text()).toContain("Loading");
  });

  it("shows error message when loadingError is set", async () => {
    mockStore.loadingError = "Network error";
    const wrapper = await mountList();
    expect(wrapper.text()).toContain("Network error");
  });

  it("shows empty message when focuses list is empty", async () => {
    mockStore.focuses = [];
    const wrapper = await mountList();
    expect(wrapper.text()).toContain("No focus items found.");
  });
});

// ─── Focus cards ──────────────────────────────────────────────────────────────

describe("AdminCurrentFocusList — focus cards", () => {
  it("renders a card for each focus", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    expect(wrapper.findAll(".focus-card-admin").length).toBe(2);
  });

  it("renders focus titles", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    expect(wrapper.text()).toContain("Focus One");
    expect(wrapper.text()).toContain("Focus Two");
  });

  it("shows 'No image' placeholder when image_url is null", async () => {
    mockStore.focuses = [{ id: 1, title: "F", description: "D", progress: 10, status: "active", image_url: null }];
    const wrapper = await mountList();
    expect(wrapper.text()).toContain("No image");
  });

  it("renders cover image when image_url is set", async () => {
    mockStore.focuses = [{ id: 2, title: "F", description: "D", progress: 10, status: "active", image_url: "cover.jpg" }];
    const wrapper = await mountList();
    expect(wrapper.find("img.cover-thumb").attributes("src")).toBe("cover.jpg");
  });

  it("shows 'Deleting…' and disables button when deletingId matches", async () => {
    mockStore.focuses = sampleFocuses;
    mockStore.deletingId = 1;
    const wrapper = await mountList();
    const firstCard = wrapper.findAll(".focus-card-admin")[0];
    expect(firstCard.text()).toContain("Deleting…");
    const deleteBtn = firstCard.findAll(".card-actions button")[1];
    expect(deleteBtn.element.disabled).toBe(true);
  });
});

// ─── Navigation ───────────────────────────────────────────────────────────────

describe("AdminCurrentFocusList — navigation", () => {
  it("Add focus button navigates to /admin/current-focus/create", async () => {
    const wrapper = await mountList();
    await wrapper.find("button.create-btn").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/current-focus/create");
  });

  it("Edit button navigates to /admin/current-focus/:id/edit", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    const editBtn = wrapper.findAll(".focus-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Edit");
    await editBtn.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/current-focus/1/edit");
  });
});

// ─── Delete modal ─────────────────────────────────────────────────────────────

describe("AdminCurrentFocusList — delete modal", () => {
  it("modal is hidden initially", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
  });

  it("clicking Delete shows the confirmation modal with focus title", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    const deleteBtn = wrapper.findAll(".focus-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(true);
    expect(wrapper.text()).toContain("Focus One");
  });

  it("Cancel button closes modal without calling deleteFocus", async () => {
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();
    const deleteBtn = wrapper.findAll(".focus-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    await wrapper.find(".modal-actions button").trigger("click");
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
    expect(mockDeleteFocus).not.toHaveBeenCalled();
  });

  it("Yes delete button calls store.deleteFocus", async () => {
    mockDeleteFocus.mockResolvedValue({ ok: true });
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();

    const deleteBtn = wrapper.findAll(".focus-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    const confirmBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await confirmBtn.trigger("click");
    await flushPromises();
    expect(mockDeleteFocus).toHaveBeenCalledWith(sampleFocuses[0]);
  });

  it("closes modal and calls deleteFocus when delete fails", async () => {
    mockDeleteFocus.mockResolvedValue({ ok: false, message: "Storage error" });
    mockStore.focuses = sampleFocuses;
    const wrapper = await mountList();

    const deleteBtn = wrapper.findAll(".focus-card-admin")[0]
      .findAll("button")
      .find((b) => b.text() === "Delete");
    await deleteBtn.trigger("click");

    const confirmBtn = wrapper.findAll(".modal-actions button").find((b) =>
      b.text().includes("Yes")
    );
    await confirmBtn.trigger("click");
    await flushPromises();
    expect(mockDeleteFocus).toHaveBeenCalledWith(sampleFocuses[0]);
    expect(wrapper.find(".modal-backdrop").exists()).toBe(false);
  });
});
