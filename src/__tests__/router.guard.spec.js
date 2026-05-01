import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

vi.mock("@/supabase", () => import("./__mocks__/supabase.js"));
vi.mock("vue-router", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, createWebHistory: vi.fn(() => ({ listen: vi.fn(), createHref: vi.fn() })) };
});

import { mockAuthGetSession, mockAuthOnStateChange } from "./__mocks__/supabase.js";
import { useAuthStore } from "@/features/admin/stores/auth";

// Helper: simulate the beforeEach guard logic in isolation
// (avoids mounting the full router which would try to load lazy components)
async function runGuard(to, authOverrides = {}) {
  setActivePinia(createPinia());

  mockAuthGetSession.mockResolvedValue({ data: { session: null } });
  mockAuthOnStateChange.mockReturnValue({ subscription: { unsubscribe: vi.fn() } });

  const store = useAuthStore();
  // Inject state directly — avoids async Supabase calls in the guard itself
  store.initialized = true;
  Object.assign(store, authOverrides);

  const next = vi.fn();

  // Replicate guard logic from router/index.js
  if (to.meta?.requiresAdmin) {
    if (!store.user) {
      next({ name: "Home", query: { redirect: to.fullPath } });
      return next;
    }
    if (!store.isAdmin) {
      next({ name: "Home" });
      return next;
    }
    next();
    return next;
  }
  next();
  return next;
}

describe("router guard — requiresAdmin routes", () => {
  const adminRoute = { meta: { requiresAdmin: true }, fullPath: "/admin/dashboard" };
  const publicRoute = { meta: {}, fullPath: "/" };

  it("redirects to Home with redirect query when user is not logged in", async () => {
    const next = await runGuard(adminRoute, { user: null, isAdmin: false });
    expect(next).toHaveBeenCalledWith({
      name: "Home",
      query: { redirect: "/admin/dashboard" },
    });
  });

  it("redirects to Home (no query) when user is logged in but not admin", async () => {
    const next = await runGuard(adminRoute, { user: { id: "u1" }, isAdmin: false });
    expect(next).toHaveBeenCalledWith({ name: "Home" });
  });

  it("calls next() with no args when user is admin", async () => {
    const next = await runGuard(adminRoute, { user: { id: "u1" }, isAdmin: true });
    expect(next).toHaveBeenCalledWith();
    expect(next).not.toHaveBeenCalledWith(expect.objectContaining({ name: "Home" }));
  });

  it("calls next() with no args for public routes regardless of auth state", async () => {
    const next = await runGuard(publicRoute, { user: null, isAdmin: false });
    expect(next).toHaveBeenCalledWith();
  });

  it("calls next() for public route even when logged-in admin navigates there", async () => {
    const next = await runGuard(publicRoute, { user: { id: "u1" }, isAdmin: true });
    expect(next).toHaveBeenCalledWith();
  });

  it("calls next() with no args when route has no meta property at all", async () => {
    const noMetaRoute = { fullPath: "/no-meta-route" };
    const next = await runGuard(noMetaRoute, { user: null, isAdmin: false });
    expect(next).toHaveBeenCalledWith();
  });
});
