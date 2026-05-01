import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

vi.mock("@/supabase", () => import("./__mocks__/supabase.js"));

import {
  mockAuthGetSession,
  mockAuthSignIn,
  mockAuthSignOut,
  mockAuthOnStateChange,
  mockFrom,
  mockSelect,
  mockEq,
  mockMaybeSingle,
} from "./__mocks__/supabase.js";
import { useAuthStore } from "@/features/admin/stores/auth";

const MOCK_SESSION = { user: { id: "user-1" } };
const MOCK_PROFILE = { is_admin: true, full_name: "Admin User" };

function setupProfileMock(profile = MOCK_PROFILE, error = null) {
  // Each call to .from().select().eq().maybeSingle() must resolve
  mockMaybeSingle.mockResolvedValue({ data: profile, error });
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  // Default: no active session
  mockAuthGetSession.mockResolvedValue({ data: { session: null } });
  // Default: onAuthStateChange returns a subscription object
  mockAuthOnStateChange.mockReturnValue({ subscription: { unsubscribe: vi.fn() } });
  // Restore chain returns
  mockSelect.mockReturnValue({ eq: mockEq });
  mockEq.mockReturnValue({ maybeSingle: mockMaybeSingle });
  mockFrom.mockReturnValue({ select: mockSelect });
});

// ─── signIn ────────────────────────────────────────────────────────────────

describe("signIn", () => {
  it("sets session and user on success", async () => {
    mockAuthSignIn.mockResolvedValue({ data: { session: MOCK_SESSION }, error: null });
    setupProfileMock();

    const store = useAuthStore();
    await store.signIn("a@b.com", "pass");

    expect(store.session).toEqual(MOCK_SESSION);
    expect(store.user).toEqual(MOCK_SESSION.user);
  });

  it("sets loading to false after success", async () => {
    mockAuthSignIn.mockResolvedValue({ data: { session: MOCK_SESSION }, error: null });
    setupProfileMock();

    const store = useAuthStore();
    await store.signIn("a@b.com", "pass");

    expect(store.loading).toBe(false);
  });

  it("throws and clears loading on auth error", async () => {
    mockAuthSignIn.mockResolvedValue({ data: {}, error: new Error("Invalid credentials") });

    const store = useAuthStore();
    await expect(store.signIn("a@b.com", "wrong")).rejects.toThrow("Invalid credentials");
    expect(store.loading).toBe(false);
  });

  it("does not set isAdmin when profile fetch is skipped", async () => {
    mockAuthSignIn.mockResolvedValue({ data: { session: null }, error: null });

    const store = useAuthStore();
    await store.signIn("a@b.com", "pass");

    expect(store.isAdmin).toBe(false);
  });
});

// ─── signOut ───────────────────────────────────────────────────────────────

describe("signOut", () => {
  it("clears all session state", async () => {
    mockAuthSignOut.mockResolvedValue({});
    mockAuthSignIn.mockResolvedValue({ data: { session: MOCK_SESSION }, error: null });
    setupProfileMock();

    const store = useAuthStore();
    await store.signIn("a@b.com", "pass");
    await store.signOut();

    expect(store.session).toBeNull();
    expect(store.user).toBeNull();
    expect(store.profile).toBeNull();
    expect(store.isAdmin).toBe(false);
  });

  it("clears state even when supabase.auth.signOut throws", async () => {
    mockAuthSignOut.mockRejectedValue(new Error("network error"));
    mockAuthSignIn.mockResolvedValue({ data: { session: MOCK_SESSION }, error: null });
    setupProfileMock();

    const store = useAuthStore();
    await store.signIn("a@b.com", "pass");
    await store.signOut(); // should not throw

    expect(store.user).toBeNull();
    expect(store.isAdmin).toBe(false);
  });
});

// ─── fetchProfile ──────────────────────────────────────────────────────────

describe("fetchProfile", () => {
  it("sets isAdmin true when profile.is_admin is true", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    setupProfileMock({ is_admin: true, full_name: "Admin" });

    await store.fetchProfile();

    expect(store.isAdmin).toBe(true);
    expect(store.profile).toEqual({ is_admin: true, full_name: "Admin" });
  });

  it("sets isAdmin false when profile.is_admin is false", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    setupProfileMock({ is_admin: false, full_name: "Regular" });

    await store.fetchProfile();

    expect(store.isAdmin).toBe(false);
  });

  it("sets isAdmin false when profile is null", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    setupProfileMock(null);

    await store.fetchProfile();

    expect(store.isAdmin).toBe(false);
    expect(store.profile).toBeNull();
  });

  it("keeps existing state on supabase error (does not wipe isAdmin)", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    store.isAdmin = true;
    mockMaybeSingle.mockResolvedValue({ data: null, error: new Error("db error") });

    await store.fetchProfile();

    expect(store.isAdmin).toBe(true); // preserved on error
  });

  it("skips fetch and clears profile when user is null", async () => {
    const store = useAuthStore();
    store.user = null;
    store.profile = { is_admin: true };
    store.isAdmin = true;

    await store.fetchProfile();

    expect(store.profile).toBeNull();
    expect(store.isAdmin).toBe(false);
  });

  it("sets loading false after fetch completes", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    setupProfileMock(MOCK_PROFILE);

    await store.fetchProfile();

    expect(store.loading).toBe(false);
  });
});

// ─── _clearSession ─────────────────────────────────────────────────────────

describe("_clearSession", () => {
  it("resets all session fields to null/false", () => {
    const store = useAuthStore();
    store.session = MOCK_SESSION;
    store.user = MOCK_SESSION.user;
    store.profile = MOCK_PROFILE;
    store.isAdmin = true;

    store._clearSession();

    expect(store.session).toBeNull();
    expect(store.user).toBeNull();
    expect(store.profile).toBeNull();
    expect(store.isAdmin).toBe(false);
  });
});

// ─── init ──────────────────────────────────────────────────────────────────

describe("init", () => {
  it("sets initialized to true after completion", async () => {
    mockAuthGetSession.mockResolvedValue({ data: { session: null } });

    const store = useAuthStore();
    await store.init();

    expect(store.initialized).toBe(true);
  });

  it("is idempotent — second call is a no-op", async () => {
    const store = useAuthStore();
    await store.init();
    await store.init();

    expect(mockAuthGetSession).toHaveBeenCalledTimes(1);
  });

  it("applies session from getSession on init", async () => {
    mockAuthGetSession.mockResolvedValue({ data: { session: MOCK_SESSION } });
    setupProfileMock();

    const store = useAuthStore();
    await store.init();

    expect(store.user).toEqual(MOCK_SESSION.user);
  });
});

// ─── unsubscribe ───────────────────────────────────────────────────────────

describe("unsubscribe", () => {
  it("calls unsubscribe on subscription and nulls it", async () => {
    const unsubFn = vi.fn();
    mockAuthOnStateChange.mockReturnValue({ subscription: { unsubscribe: unsubFn } });
    mockAuthGetSession.mockResolvedValue({ data: { session: null } });

    const store = useAuthStore();
    await store.init();
    store.unsubscribe();

    expect(unsubFn).toHaveBeenCalled();
    expect(store._subscription).toBeNull();
  });

  it("calls remove() when subscription uses .remove shape", async () => {
    const removeFn = vi.fn();
    mockAuthOnStateChange.mockReturnValue({ remove: removeFn });
    mockAuthGetSession.mockResolvedValue({ data: { session: null } });

    const store = useAuthStore();
    await store.init();
    // Manually set subscription to the listener shape (without .subscription wrapper)
    store._subscription = { remove: removeFn };
    store.unsubscribe();

    expect(removeFn).toHaveBeenCalled();
  });

  it("is a no-op when _subscription is null", () => {
    const store = useAuthStore();
    store._subscription = null;
    expect(() => store.unsubscribe()).not.toThrow();
  });

  it("cancels _pendingNullCheckId timer if one is pending", () => {
    vi.useFakeTimers();
    const store = useAuthStore();
    store._pendingNullCheckId = setTimeout(() => {}, 10000);
    store._subscription = { unsubscribe: vi.fn() };

    store.unsubscribe();

    expect(store._pendingNullCheckId).toBeNull();
    vi.useRealTimers();
  });
});

// ─── _applySession ─────────────────────────────────────────────────────────

describe("_applySession", () => {
  it("clears session, user, profile and isAdmin when called with null", () => {
    const store = useAuthStore();
    store.profile = MOCK_PROFILE;
    store.isAdmin = true;

    store._applySession(null);

    expect(store.session).toBeNull();
    expect(store.user).toBeNull();
    expect(store.profile).toBeNull();
    expect(store.isAdmin).toBe(false);
  });
});

// ─── init edge cases ────────────────────────────────────────────────────────

describe("init — edge cases", () => {
  it("sets initialized to true even when getSession throws", async () => {
    mockAuthGetSession.mockRejectedValue(new Error("network error"));

    const store = useAuthStore();
    await store.init();

    expect(store.initialized).toBe(true);
    expect(store.session).toBeNull();
  });
});

// ─── fetchProfile edge cases ────────────────────────────────────────────────

describe("fetchProfile — edge cases", () => {
  it("preserves existing profile on supabase error", async () => {
    const store = useAuthStore();
    store.user = { id: "user-1" };
    store.profile = MOCK_PROFILE;
    mockMaybeSingle.mockResolvedValue({ data: null, error: new Error("db error") });

    await store.fetchProfile();

    expect(store.profile).toEqual(MOCK_PROFILE);
  });
});
