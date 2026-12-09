import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

const mockStorageUpload = vi.fn();
const mockStorageRemove = vi.fn();
const mockInsert = vi.fn();
const mockDelete = vi.fn();
const mockMaybeSingle = vi.fn();
const mockToastError = vi.fn();

vi.mock("@/supabase.js", () => ({
  supabase: {
    from: () => ({
      insert: mockInsert,
      delete: mockDelete,
      select: () => ({ eq: () => ({ maybeSingle: mockMaybeSingle }) }),
    }),
    storage: {
      from: () => ({
        upload: mockStorageUpload,
        remove: mockStorageRemove,
        getPublicUrl: (path) => ({ data: { publicUrl: `https://cdn.test/${path}` } }),
      }),
    },
  },
}));

vi.mock("vue-toastification", () => ({
  useToast: () => ({ error: mockToastError, success: vi.fn() }),
}));

import { useCvFilesStore } from "@/features/cv/stores/cvFiles.js";

const buildDocFile = () =>
  new File(["content"], "cv.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockStorageUpload.mockResolvedValue({ error: null });
  mockStorageRemove.mockResolvedValue({ error: null });
});

describe("cvFiles store — upload", () => {
  it("removes the uploaded file when the database insert fails", async () => {
    mockInsert.mockResolvedValue({ error: new Error("insert failed") });
    const store = useCvFilesStore();

    const result = await store.upload("My CV", buildDocFile());

    expect(result.ok).toBe(false);
    expect(mockStorageRemove).toHaveBeenCalledTimes(1);
    expect(mockStorageRemove.mock.calls[0][0]).toHaveLength(1);
  });
});

describe("cvFiles store — remove", () => {
  it("refuses to delete the active CV", async () => {
    const store = useCvFilesStore();

    const result = await store.remove({ id: "1", label: "Live", is_active: true });

    expect(result.ok).toBe(false);
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalled();
  });

  it("keeps the stored files when the database deletes no row", async () => {
    mockDelete.mockReturnValue({
      eq: () => ({ select: async () => ({ data: [], error: null }) }),
    });
    const store = useCvFilesStore();

    const result = await store.remove({ id: "1", label: "Stale", is_active: false, storage_path: "a.pdf" });

    expect(result.ok).toBe(false);
    expect(mockStorageRemove).not.toHaveBeenCalled();
  });
});

describe("cvFiles store — fetchActive", () => {
  it("queries only once after a successful load", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: { storage_path: "a.pdf", file_name: "a.pdf" },
      error: null,
    });
    const store = useCvFilesStore();

    await store.fetchActive();
    await store.fetchActive();

    expect(mockMaybeSingle).toHaveBeenCalledTimes(1);
    expect(store.activeDownloadUrl).toContain("a.pdf");
  });
});
