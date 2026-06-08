import { describe, it, expect, vi, beforeEach } from "vitest";
import { setActivePinia, createPinia } from "pinia";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const toastSuccess = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock("vue-toastification", () => ({
  useToast: () => ({ success: toastSuccess, error: toastError }),
}));

const mockFrom = vi.hoisted(() => vi.fn());
const mockStorageFrom = vi.hoisted(() => vi.fn());

vi.mock("@/supabase.js", () => ({
  supabase: {
    from: mockFrom,
    storage: { from: mockStorageFrom },
  },
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeChain(overrides = {}) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    limit: vi.fn().mockResolvedValue({ data: null, error: null, count: 0 }),
    then: undefined,
    ...overrides,
  };
  // make the chain itself thenable for queries that don't call .single()
  chain[Symbol.iterator] = undefined;
  return chain;
}

function makeStorageChain(overrides = {}) {
  return {
    upload: vi.fn().mockResolvedValue({ error: null }),
    remove: vi.fn().mockResolvedValue({ error: null }),
    getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: "https://example.com/focus-images/focuses/test.jpg" } }),
    ...overrides,
  };
}

// ─── Setup ───────────────────────────────────────────────────────────────────

let store;
beforeEach(async () => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  const { useCurrentFocusStore } = await import("@/features/current-focus/stores/currentFocus.js");
  store = useCurrentFocusStore();
});

// ─── Initial state ────────────────────────────────────────────────────────────

describe("currentFocus store — initial state", () => {
  it("has empty focuses array", () => {
    expect(store.focuses).toEqual([]);
  });

  it("has totalItems of 0", () => {
    expect(store.totalItems).toBe(0);
  });

  it("isLoading is false", () => {
    expect(store.isLoading).toBe(false);
  });

  it("isFormValid is false on empty form", () => {
    expect(store.isFormValid).toBe(false);
  });
});

// ─── Validation ───────────────────────────────────────────────────────────────

describe("currentFocus store — validation", () => {
  it("sets title error when title is too short", () => {
    store.title = "ab";
    store.validateField("title");
    expect(store.errors.title).toBeTruthy();
  });

  it("clears title error when title is valid", () => {
    store.title = "Valid title";
    store.validateField("title");
    expect(store.errors.title).toBe("");
  });

  it("sets description error when description is too short", () => {
    store.description = "short";
    store.validateField("description");
    expect(store.errors.description).toBeTruthy();
  });

  it("sets progress error when progress is out of range", () => {
    store.progress = 150;
    store.validateField("progress");
    expect(store.errors.progress).toBeTruthy();
  });

  it("clears progress error for valid value", () => {
    store.progress = 50;
    store.validateField("progress");
    expect(store.errors.progress).toBe("");
  });

  it("sets imageFile error for oversized file", () => {
    const bigFile = new File(["x".repeat(6 * 1024 * 1024)], "big.jpg", { type: "image/jpeg" });
    store.imageFile = bigFile;
    store.validateField("imageFile");
    expect(store.errors.imageFile).toBeTruthy();
  });

  it("sets imageFile error for wrong mime type", () => {
    const txtFile = new File(["data"], "file.txt", { type: "text/plain" });
    store.imageFile = txtFile;
    store.validateField("imageFile");
    expect(store.errors.imageFile).toBeTruthy();
  });

  it("isFormValid is true when all fields are valid", () => {
    store.title = "My Focus Item";
    store.description = "This is a valid description with enough length.";
    store.progress = 40;
    store.status = "active";
    store.imageFile = null;
    expect(store.isFormValid).toBe(true);
  });
});

// ─── resetForm ────────────────────────────────────────────────────────────────

describe("currentFocus store — resetForm", () => {
  it("clears all form fields", () => {
    store.title = "Test";
    store.description = "Some desc";
    store.progress = 80;
    store.status = "completed";
    store.resetForm();
    expect(store.title).toBe("");
    expect(store.description).toBe("");
    expect(store.progress).toBe(0);
    expect(store.status).toBe("active");
    expect(store.imageFile).toBeNull();
    expect(store.imagePreview).toBeNull();
  });
});

// ─── fetchFocuses ─────────────────────────────────────────────────────────────

describe("currentFocus store — fetchFocuses", () => {
  it("populates focuses on success", async () => {
    const chain = makeChain();
    chain.order.mockResolvedValue({ data: [{ id: 1, title: "A" }], error: null });
    mockFrom.mockReturnValue(chain);

    await store.fetchFocuses();
    expect(store.focuses).toEqual([{ id: 1, title: "A" }]);
    expect(store.isLoading).toBe(false);
  });

  it("sets loadingError on failure", async () => {
    const chain = makeChain();
    chain.order.mockResolvedValue({ data: null, error: { message: "DB error" } });
    mockFrom.mockReturnValue(chain);

    await store.fetchFocuses();
    expect(store.loadingError).toBe("DB error");
    expect(store.focuses).toEqual([]);
  });
});

// ─── fetchFocusesAdmin ────────────────────────────────────────────────────────

describe("currentFocus store — fetchFocusesAdmin", () => {
  it("sets totalItems from count query", async () => {
    // count query: .from().select("id", { count: "exact", head: true }) resolves directly
    const countChain = {
      select: vi.fn().mockResolvedValue({ count: 3, error: null }),
    };

    const dataChain = makeChain();
    dataChain.range = vi.fn().mockResolvedValue({ data: [{ id: 1 }, { id: 2 }, { id: 3 }], error: null });

    let call = 0;
    mockFrom.mockImplementation(() => (call++ === 0 ? countChain : dataChain));

    await store.fetchFocusesAdmin(1, 10);
    expect(store.totalItems).toBe(3);
    expect(store.focuses.length).toBe(3);
  });

  it("sets empty focuses when count is 0", async () => {
    const countChain = {
      select: vi.fn().mockResolvedValue({ count: 0, error: null }),
    };
    mockFrom.mockReturnValue(countChain);

    await store.fetchFocusesAdmin(1, 10);
    expect(store.focuses).toEqual([]);
    expect(store.totalItems).toBe(0);
  });
});

// ─── fetchFocusById ───────────────────────────────────────────────────────────

describe("currentFocus store — fetchFocusById", () => {
  it("returns focus data on success", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 5, title: "Focus" }, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await store.fetchFocusById(5);
    expect(result).toEqual({ id: 5, title: "Focus" });
  });

  it("returns null and sets loadingError on failure", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: null, error: { message: "not found" } });
    mockFrom.mockReturnValue(chain);

    const result = await store.fetchFocusById(99);
    expect(result).toBeNull();
    expect(store.loadingError).toBe("not found");
  });
});

// ─── createFocus ──────────────────────────────────────────────────────────────

describe("currentFocus store — createFocus", () => {
  beforeEach(() => {
    store.title = "My Focus Title";
    store.description = "Detailed description with enough chars for validation.";
    store.progress = 30;
    store.status = "active";
    store.imageFile = null;
  });

  it("returns validation_failed when form is invalid", async () => {
    store.title = "";
    const result = await store.createFocus();
    expect(result.ok).toBe(false);
    expect(result.message).toBe("validation_failed");
  });

  it("inserts row and returns ok on success (no image)", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 10, title: "My Focus Title" }, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await store.createFocus();
    expect(result.ok).toBe(true);
    expect(toastSuccess).toHaveBeenCalled();
    expect(store.title).toBe("");
  });

  it("uploads image before inserting when imageFile is set", async () => {
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    store.imageFile = file;
    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 11 }, error: null });
    mockFrom.mockReturnValue(chain);

    await store.createFocus();
    expect(storageChain.upload).toHaveBeenCalled();
  });

  it("shows error toast when insert fails", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: null, error: { message: "insert error" } });
    mockFrom.mockReturnValue(chain);

    const result = await store.createFocus();
    expect(result.ok).toBe(false);
    expect(toastError).toHaveBeenCalled();
  });

  it("deletes uploaded image from storage when DB insert fails", async () => {
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    store.imageFile = file;

    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.single.mockResolvedValue({ data: null, error: { message: "insert error" } });
    mockFrom.mockReturnValue(chain);

    await store.createFocus();
    expect(storageChain.remove).toHaveBeenCalled();
  });

  it("does not call storage remove when insert succeeds", async () => {
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    store.imageFile = file;

    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 12 }, error: null });
    mockFrom.mockReturnValue(chain);

    await store.createFocus();
    expect(storageChain.remove).not.toHaveBeenCalled();
  });
});

// ─── updateFocus ──────────────────────────────────────────────────────────────

describe("currentFocus store — updateFocus", () => {
  beforeEach(() => {
    store.title = "Updated Title";
    store.description = "Updated description with enough length here.";
    store.progress = 60;
    store.status = "active";
    store.imageFile = null;
  });

  it("returns validation_failed when form is invalid", async () => {
    store.title = "";
    const result = await store.updateFocus(1, null, null);
    expect(result.ok).toBe(false);
    expect(result.message).toBe("validation_failed");
  });

  it("updates DB row and returns ok on success (no new image)", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 1 }, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await store.updateFocus(1, null, null);
    expect(result.ok).toBe(true);
    expect(toastSuccess).toHaveBeenCalled();
  });

  it("deletes uploaded image from storage when DB update fails", async () => {
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    store.imageFile = file;

    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.single.mockResolvedValue({ data: null, error: { message: "update error" } });
    mockFrom.mockReturnValue(chain);

    const result = await store.updateFocus(1, null, null);
    expect(result.ok).toBe(false);
    expect(storageChain.remove).toHaveBeenCalled();
  });

  it("does not call storage remove when DB update succeeds with new image", async () => {
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    store.imageFile = file;

    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.single.mockResolvedValue({ data: { id: 1 }, error: null });
    mockFrom.mockReturnValue(chain);

    // No originalImageUrl so cleanup of old image is skipped too
    await store.updateFocus(1, null, null);
    expect(storageChain.remove).not.toHaveBeenCalled();
  });

  it("shows error toast when update fails", async () => {
    const chain = makeChain();
    chain.single.mockResolvedValue({ data: null, error: { message: "update error" } });
    mockFrom.mockReturnValue(chain);

    const result = await store.updateFocus(1, null, null);
    expect(result.ok).toBe(false);
    expect(toastError).toHaveBeenCalled();
  });
});

// ─── deleteFocus ──────────────────────────────────────────────────────────────

describe("currentFocus store — deleteFocus", () => {
  it("returns error for invalid focus", async () => {
    const result = await store.deleteFocus(null);
    expect(result.ok).toBe(false);
  });

  it("deletes DB row and updates local state on success", async () => {
    store.focuses = [{ id: 1, title: "F1", image_url: null }];
    store.totalItems = 1;

    const chain = makeChain();
    chain.eq.mockResolvedValue({ error: null });
    mockFrom.mockReturnValue(chain);

    const result = await store.deleteFocus({ id: 1, title: "F1", image_url: null });
    expect(result.ok).toBe(true);
    expect(store.focuses).toEqual([]);
    expect(store.totalItems).toBe(0);
    expect(toastSuccess).toHaveBeenCalled();
  });

  it("deletes image from storage when image_url is set", async () => {
    store.focuses = [{ id: 2, title: "F2", image_url: "https://example.com/focus-images/focuses/img.jpg" }];
    store.totalItems = 1;

    const storageChain = makeStorageChain();
    mockStorageFrom.mockReturnValue(storageChain);

    const chain = makeChain();
    chain.eq.mockResolvedValue({ error: null });
    mockFrom.mockReturnValue(chain);

    await store.deleteFocus({ id: 2, title: "F2", image_url: "https://example.com/focus-images/focuses/img.jpg" });
    expect(storageChain.remove).toHaveBeenCalled();
  });

  it("shows error toast when delete fails", async () => {
    const chain = makeChain();
    chain.eq.mockResolvedValue({ error: { message: "delete error" } });
    mockFrom.mockReturnValue(chain);

    const result = await store.deleteFocus({ id: 3, title: "F3", image_url: null });
    expect(result.ok).toBe(false);
    expect(toastError).toHaveBeenCalled();
  });
});
