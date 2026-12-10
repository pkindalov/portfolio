import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

vi.mock("@/supabase", () => import("./__mocks__/supabase.js"));
vi.mock("vue-toastification", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/assets/images/projects_default.webp", () => ({ default: "default.webp" }));
vi.mock("@/features/projects/data/projectData.js", () => ({ default: [] }));

import { useProjectsStore } from "@/features/projects/stores/projects";

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

// ─── slug / transliteration ────────────────────────────────────────────────

describe("computedSlug getter", () => {
  it("slugifies a plain Latin title", () => {
    const store = useProjectsStore();
    store.title = "My Cool Project";
    expect(store.computedSlug).toBe("my-cool-project");
  });

  it("transliterates Bulgarian Cyrillic title", () => {
    const store = useProjectsStore();
    store.title = "Моят Проект";
    // м=m, о=o, я=ya, т=t → "moyat"; п=p, р=r, о=o, е=e, к=k, т=t → "proekt"
    expect(store.computedSlug).toBe("moyat-proekt");
  });

  it("prefers manual slug over title when slug is set", () => {
    const store = useProjectsStore();
    store.title = "My Cool Project";
    store.slug = "custom-slug";
    expect(store.computedSlug).toBe("custom-slug");
  });

  it("falls back to title when slug is empty string", () => {
    const store = useProjectsStore();
    store.title = "Fallback Title";
    store.slug = "";
    expect(store.computedSlug).toBe("fallback-title");
  });

  it("strips leading/trailing hyphens", () => {
    const store = useProjectsStore();
    store.title = "  ---Hello World---  ";
    expect(store.computedSlug).toBe("hello-world");
  });

  it("collapses multiple spaces/special chars to single hyphen", () => {
    const store = useProjectsStore();
    store.title = "Vue.js & Node!!";
    expect(store.computedSlug).toBe("vue-js-node");
  });
});

// ─── file validation ───────────────────────────────────────────────────────

function makeFile(name, type, sizeBytes) {
  return new File([new ArrayBuffer(sizeBytes)], name, { type });
}

describe("validateField — coverFile", () => {
  it("no error for null cover", () => {
    const store = useProjectsStore();
    store.coverFile = null;
    store.validateField("coverFile");
    expect(store.errors.coverFile).toBe("");
  });

  it("no error for valid webp under 5MB", () => {
    const store = useProjectsStore();
    store.coverFile = makeFile("cover.webp", "image/webp", 1024);
    store.validateField("coverFile");
    expect(store.errors.coverFile).toBe("");
  });

  it("error for unsupported type", () => {
    const store = useProjectsStore();
    store.coverFile = makeFile("cover.gif", "image/gif", 1024);
    store.validateField("coverFile");
    expect(store.errors.coverFile).toMatch(/PNG\/JPEG\/WEBP/);
  });

  it("error when cover exceeds 5MB", () => {
    const store = useProjectsStore();
    store.coverFile = makeFile("big.jpg", "image/jpeg", 6 * 1024 * 1024);
    store.validateField("coverFile");
    expect(store.errors.coverFile).toMatch(/5MB/);
  });
});

describe("validateField — imageFiles", () => {
  it("no error for empty array", () => {
    const store = useProjectsStore();
    store.imageFiles = [];
    store.validateField("imageFiles");
    expect(store.errors.imageFiles).toBe("");
  });

  it("error when more than 8 images", () => {
    const store = useProjectsStore();
    store.imageFiles = Array.from({ length: 9 }, (_, i) =>
      makeFile(`img${i}.jpg`, "image/jpeg", 100)
    );
    store.validateField("imageFiles");
    expect(store.errors.imageFiles).toMatch(/8/);
  });

  it("error when one image is wrong type", () => {
    const store = useProjectsStore();
    store.imageFiles = [makeFile("img.bmp", "image/bmp", 100)];
    store.validateField("imageFiles");
    expect(store.errors.imageFiles).toMatch(/PNG\/JPEG\/WEBP/);
  });

  it("error when one image exceeds 5MB", () => {
    const store = useProjectsStore();
    store.imageFiles = [makeFile("img.png", "image/png", 6 * 1024 * 1024)];
    store.validateField("imageFiles");
    expect(store.errors.imageFiles).toMatch(/5MB/);
  });
});

// ─── validateField — other fields ─────────────────────────────────────────

describe("validateField — title / description / slug / tags", () => {
  it("title error when shorter than 3 chars", () => {
    const store = useProjectsStore();
    store.title = "Hi";
    store.validateField("title");
    expect(store.errors.title).toMatch(/3 characters/);
  });

  it("no title error at exactly 3 chars", () => {
    const store = useProjectsStore();
    store.title = "Vue";
    store.validateField("title");
    expect(store.errors.title).toBe("");
  });

  it("description error when shorter than 10 chars", () => {
    const store = useProjectsStore();
    store.description = "Short";
    store.validateField("description");
    expect(store.errors.description).toMatch(/10 characters/);
  });

  it("slug error when contains invalid characters", () => {
    const store = useProjectsStore();
    store.slug = "My Slug!";
    store.validateField("slug");
    expect(store.errors.slug).toMatch(/lowercase/);
  });

  it("no slug error for empty slug (auto-generated from title)", () => {
    const store = useProjectsStore();
    store.slug = "";
    store.validateField("slug");
    expect(store.errors.slug).toBe("");
  });

  it("tags error when more than 10 tags", () => {
    const store = useProjectsStore();
    store.tagsInput = "a,b,c,d,e,f,g,h,i,j,k";
    store.validateField("tagsInput");
    expect(store.errors.tagsInput).toMatch(/10/);
  });
});

// ─── isFormValid getter ────────────────────────────────────────────────────

describe("isFormValid getter", () => {
  it("is false with default (empty) state", () => {
    const store = useProjectsStore();
    expect(store.isFormValid).toBe(false);
  });

  it("is true with all required fields valid", () => {
    const store = useProjectsStore();
    store.title = "Valid Title";
    store.description = "This is a valid description with enough text.";
    store.slug = "";
    store.tagsInput = "vue,js";
    store.coverFile = null;
    store.imageFiles = [];
    expect(store.isFormValid).toBe(true);
  });

  it("is false when cover file has wrong type", () => {
    const store = useProjectsStore();
    store.title = "Valid Title";
    store.description = "This is a valid description with enough text.";
    store.coverFile = makeFile("bad.gif", "image/gif", 100);
    expect(store.isFormValid).toBe(false);
  });
});

// ─── pendingUploads helpers ────────────────────────────────────────────────

describe("addPendingUpload / removePendingUpload", () => {
  it("adds a path and deduplicates", () => {
    const store = useProjectsStore();
    store.addPendingUpload("projects/my-project/img.jpg");
    store.addPendingUpload("projects/my-project/img.jpg");
    expect(store.pendingUploads).toHaveLength(1);
  });

  it("strips leading slash before storing", () => {
    const store = useProjectsStore();
    store.addPendingUpload("/projects/my-project/img.jpg");
    expect(store.pendingUploads[0]).toBe("projects/my-project/img.jpg");
  });

  it("removes a path correctly", () => {
    const store = useProjectsStore();
    store.addPendingUpload("projects/my-project/img.jpg");
    store.removePendingUpload("projects/my-project/img.jpg");
    expect(store.pendingUploads).toHaveLength(0);
  });

  it("removePendingUpload also strips leading slash", () => {
    const store = useProjectsStore();
    store.addPendingUpload("projects/my-project/img.jpg");
    store.removePendingUpload("/projects/my-project/img.jpg");
    expect(store.pendingUploads).toHaveLength(0);
  });
});

// ─── deleteProject — guard ─────────────────────────────────────────────────

describe("deleteProject — invalid input guard", () => {
  it("returns ok:false for null project", async () => {
    const store = useProjectsStore();
    const result = await store.deleteProject(null);
    expect(result).toEqual({ ok: false, message: "Invalid project" });
  });

  it("returns ok:false for project without id", async () => {
    const store = useProjectsStore();
    const result = await store.deleteProject({ title: "No ID" });
    expect(result).toEqual({ ok: false, message: "Invalid project" });
  });
});

// ─── computedSlug edge cases ───────────────────────────────────────────────

describe("computedSlug — edge cases", () => {
  it("returns empty string when both title and slug are empty", () => {
    const store = useProjectsStore();
    store.title = "";
    store.slug = "";
    expect(store.computedSlug).toBe("");
  });

  it("returns a truthy timestamp fallback when title contains only special characters", () => {
    const store = useProjectsStore();
    store.title = "--- !!!";
    store.slug = "";
    // All chars are stripped by slugify, so it falls back to Date.now().toString(36)
    expect(store.computedSlug).toBeTruthy();
    expect(store.computedSlug).not.toBe("--- !!!");
  });
});

// ─── validateField boundary values ────────────────────────────────────────

describe("validateField — boundary values", () => {
  it("no description error at exactly 10 chars", () => {
    const store = useProjectsStore();
    store.description = "1234567890";
    store.validateField("description");
    expect(store.errors.description).toBe("");
  });

  it("no tags error for exactly 10 tags", () => {
    const store = useProjectsStore();
    store.tagsInput = "a,b,c,d,e,f,g,h,i,j";
    store.validateField("tagsInput");
    expect(store.errors.tagsInput).toBe("");
  });

  it("no error for exactly 8 images", () => {
    const store = useProjectsStore();
    store.imageFiles = Array.from({ length: 8 }, (_, i) =>
      makeFile(`img${i}.jpg`, "image/jpeg", 100)
    );
    store.validateField("imageFiles");
    expect(store.errors.imageFiles).toBe("");
  });

  it("no slug error for valid slug containing numbers and hyphens", () => {
    const store = useProjectsStore();
    store.slug = "my-project-123";
    store.validateField("slug");
    expect(store.errors.slug).toBe("");
  });
});

// ─── pendingUploads — null guards ─────────────────────────────────────────

describe("addPendingUpload / removePendingUpload — null guards", () => {
  it("addPendingUpload with null is a no-op", () => {
    const store = useProjectsStore();
    store.addPendingUpload(null);
    expect(store.pendingUploads).toHaveLength(0);
  });

  it("removePendingUpload with null does not throw and leaves list unchanged", () => {
    const store = useProjectsStore();
    store.addPendingUpload("some/path");
    store.removePendingUpload(null);
    expect(store.pendingUploads).toHaveLength(1);
  });
});

// ─── validateAll ──────────────────────────────────────────────────────────

describe("validateAll", () => {
  it("returns false and populates errors when fields are invalid", () => {
    const store = useProjectsStore();
    const result = store.validateAll();
    expect(result).toBe(false);
    expect(store.errors.title).toMatch(/3 characters/);
    expect(store.errors.description).toMatch(/10 characters/);
  });

  it("returns true when all required fields are valid", () => {
    const store = useProjectsStore();
    store.title = "Valid Title";
    store.description = "This is a valid description with enough text.";
    store.slug = "";
    store.categoryId = 1;
    store.tagsInput = "vue,js";
    store.coverFile = null;
    store.imageFiles = [];
    expect(store.validateAll()).toBe(true);
  });

  it("returns false with an inline error when no category is selected", () => {
    const store = useProjectsStore();
    store.title = "Valid Title";
    store.description = "This is a valid description with enough text.";
    store.categoryId = null;
    expect(store.validateAll()).toBe(false);
    expect(store.errors.categoryId).toBe("Please select a category.");
  });
});
