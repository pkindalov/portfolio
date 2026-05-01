import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

vi.mock("@/supabase", () => import("./__mocks__/supabase.js"));

import { supabase } from "./__mocks__/supabase.js";
import { useCategoriesStore } from "@/features/projects/stores/categories";

// Build a fresh chainable mock for each test
function makeChain(result) {
  const chain = {};
  const methods = ["select", "eq", "order", "range", "insert", "update", "delete", "single", "limit"];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  // The final awaited call resolves to `result`
  chain.then = (resolve) => Promise.resolve(result).then(resolve);
  return chain;
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

// ─── getters ───────────────────────────────────────────────────────────────

describe("getters", () => {
  it("totalPages is 1 when total is 0", () => {
    const store = useCategoriesStore();
    store.total = 0;
    store.perPage = 10;
    expect(store.totalPages).toBe(1);
  });

  it("totalPages rounds up correctly", () => {
    const store = useCategoriesStore();
    store.total = 11;
    store.perPage = 10;
    expect(store.totalPages).toBe(2);
  });

  it("from returns correct 1-based start index", () => {
    const store = useCategoriesStore();
    store.page = 2;
    store.perPage = 10;
    expect(store.from).toBe(11);
  });

  it("to returns correct end index clamped to total", () => {
    const store = useCategoriesStore();
    store.page = 2;
    store.perPage = 10;
    store.total = 15;
    expect(store.to).toBe(15); // 15 < 20, clamped
  });
});

// ─── fetchAll ──────────────────────────────────────────────────────────────

describe("fetchAll", () => {
  it("sets categories and total from supabase response", async () => {
    const rows = [{ id: 1, name: "Frontend", description: "" }];
    supabase.from.mockReturnValue(makeChain({ data: rows, error: null, count: 1 }));

    const store = useCategoriesStore();
    await store.fetchAll(1, 10);

    expect(store.categories).toEqual(rows);
    expect(store.total).toBe(1);
    expect(store.loading).toBe(false);
  });

  it("sets error on supabase failure", async () => {
    supabase.from.mockReturnValue(makeChain({ data: null, error: new Error("db down"), count: null }));

    const store = useCategoriesStore();
    await store.fetchAll(1, 10);

    expect(store.error).toBe("db down");
    expect(store.loading).toBe(false);
  });

  it("normalizes page/perPage — clamps negative perPage to 1", async () => {
    supabase.from.mockReturnValue(makeChain({ data: [], error: null, count: 0 }));

    const store = useCategoriesStore();
    await store.fetchAll(0, -5); // both invalid

    expect(store.page).toBe(1);
    expect(store.perPage).toBe(1);
  });
});

// ─── create ────────────────────────────────────────────────────────────────

describe("create", () => {
  it("calls supabase insert and refreshes the list", async () => {
    const newCat = { id: 10, name: "Backend", description: "Server stuff" };
    // First call: insert().select().single() -> returns new row
    // Second call: fetchAll -> select().order().range() -> returns updated list
    supabase.from
      .mockReturnValueOnce(makeChain({ data: newCat, error: null }))
      .mockReturnValue(makeChain({ data: [newCat], error: null, count: 1 }));

    const store = useCategoriesStore();
    const result = await store.create({ name: "Backend", description: "Server stuff" });

    expect(result.data).toEqual(newCat);
    expect(store.categories).toEqual([newCat]);
  });

  it("returns error object on failure", async () => {
    supabase.from.mockReturnValue(makeChain({ data: null, error: new Error("unique violation") }));

    const store = useCategoriesStore();
    const result = await store.create({ name: "Dup", description: "" });

    expect(result.error).toBe("unique violation");
    expect(store.error).toBe("unique violation");
  });
});

// ─── remove — referential integrity ───────────────────────────────────────

describe("remove", () => {
  it("blocks deletion when category is used by a project", async () => {
    // First from() call: check refs -> returns 1 project using this category
    supabase.from.mockReturnValueOnce(makeChain({ data: [{ id: 99 }], error: null }));

    const store = useCategoriesStore();
    const result = await store.remove(5);

    expect(result.error.message).toMatch(/in use/);
    expect(store.error).toMatch(/in use/);
  });

  it("proceeds with deletion when no projects reference the category", async () => {
    const deleted = { id: 5, name: "Unused", description: "" };
    // Call 1: refs check -> empty
    // Call 2: delete -> deleted row
    // Call 3: fetchAll refresh -> updated list
    supabase.from
      .mockReturnValueOnce(makeChain({ data: [], error: null }))
      .mockReturnValueOnce(makeChain({ data: deleted, error: null }))
      .mockReturnValue(makeChain({ data: [], error: null, count: 0 }));

    const store = useCategoriesStore();
    store.total = 1;
    const result = await store.remove(5);

    expect(result.data).toEqual(deleted);
    expect(store.error).toBeNull();
  });

  it("adjusts page down if current page becomes empty after deletion", async () => {
    const deleted = { id: 5, name: "Last", description: "" };
    supabase.from
      .mockReturnValueOnce(makeChain({ data: [], error: null }))
      .mockReturnValueOnce(makeChain({ data: deleted, error: null }))
      .mockReturnValue(makeChain({ data: [], error: null, count: 0 }));

    const store = useCategoriesStore();
    store.page = 3;
    store.perPage = 10;
    store.total = 21; // 3 pages of 10; deleting the last item on page 3

    await store.remove(5);

    // After deletion total becomes 20, maxPage = 2, so page should clamp to 2
    expect(store.page).toBe(2);
  });

  it("returns error on supabase refs check failure", async () => {
    supabase.from.mockReturnValueOnce(makeChain({ data: null, error: new Error("network error") }));

    const store = useCategoriesStore();
    const result = await store.remove(5);

    expect(result.error).toBe("network error");
  });
});

// ─── getAllCategories ──────────────────────────────────────────────────────

describe("getAllCategories", () => {
  it("returns all categories without pagination", async () => {
    const all = [
      { id: 1, name: "Alpha", description: "" },
      { id: 2, name: "Beta", description: "" },
    ];
    supabase.from.mockReturnValue(makeChain({ data: all, error: null }));

    const store = useCategoriesStore();
    const result = await store.getAllCategories();

    expect(store.categories).toEqual(all);
    expect(result.data).toEqual(all);
  });

  it("sets error and returns error object on failure", async () => {
    supabase.from.mockReturnValue(makeChain({ data: null, error: new Error("db error") }));

    const store = useCategoriesStore();
    const result = await store.getAllCategories();

    expect(result.error).toBe("db error");
    expect(store.error).toBe("db error");
    expect(store.loading).toBe(false);
  });
});

// ─── update ───────────────────────────────────────────────────────────────

describe("update", () => {
  it("calls supabase update and refreshes the list", async () => {
    const updated = { id: 1, name: "Updated Name", description: "Updated desc" };
    supabase.from
      .mockReturnValueOnce(makeChain({ data: updated, error: null }))
      .mockReturnValue(makeChain({ data: [updated], error: null, count: 1 }));

    const store = useCategoriesStore();
    const result = await store.update({ id: 1, name: "Updated Name", description: "Updated desc" });

    expect(result.data).toEqual(updated);
    expect(store.categories).toEqual([updated]);
  });

  it("returns error object on failure", async () => {
    supabase.from.mockReturnValue(makeChain({ data: null, error: new Error("not found") }));

    const store = useCategoriesStore();
    const result = await store.update({ id: 99, name: "Ghost", description: "" });

    expect(result.error).toBe("not found");
    expect(store.error).toBe("not found");
  });
});

// ─── remove — delete operation fails ─────────────────────────────────────

describe("remove — delete operation fails", () => {
  it("returns error when the delete call itself fails", async () => {
    supabase.from
      .mockReturnValueOnce(makeChain({ data: [], error: null })) // refs check passes
      .mockReturnValue(makeChain({ data: null, error: new Error("delete failed") }));

    const store = useCategoriesStore();
    const result = await store.remove(5);

    expect(result.error).toBe("delete failed");
    expect(store.error).toBe("delete failed");
  });
});

// ─── goToPage / setPerPage ────────────────────────────────────────────────

describe("goToPage", () => {
  it("fetches the given page and updates page state", async () => {
    supabase.from.mockReturnValue(makeChain({ data: [], error: null, count: 0 }));

    const store = useCategoriesStore();
    await store.goToPage(3);

    expect(store.page).toBe(3);
  });
});

describe("setPerPage", () => {
  it("resets to page 1 and uses the new perPage value", async () => {
    supabase.from.mockReturnValue(makeChain({ data: [], error: null, count: 0 }));

    const store = useCategoriesStore();
    store.page = 5;
    await store.setPerPage(25);

    expect(store.page).toBe(1);
    expect(store.perPage).toBe(25);
  });
});
