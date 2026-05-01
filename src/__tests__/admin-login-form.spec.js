import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { createRouter, createMemoryHistory } from "vue-router";
import AdminLoginForm from "@/features/admin/components/AdminLoginForm.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockAuth = vi.hoisted(() => ({ signIn: vi.fn() }));

vi.mock("@/features/admin/stores/auth", () => ({
  useAuthStore: () => mockAuth,
}));

// ─── Router ──────────────────────────────────────────────────────────────────

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/admin/login", component: { template: "<div />" } },
    { path: "/admin/dashboard", component: { template: "<div />" } },
    { path: "/admin/settings", component: { template: "<div />" } },
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountForm = () => mount(AdminLoginForm, { global: { plugins: [router] } });

beforeEach(async () => {
  mockAuth.signIn.mockReset();
  await router.push("/admin/login");
  await router.isReady();
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("AdminLoginForm — structure", () => {
  it("renders email and password inputs", () => {
    const wrapper = mountForm();
    expect(wrapper.find("input#email[type='email']").exists()).toBe(true);
    expect(wrapper.find("input#password[type='password']").exists()).toBe(true);
  });

  it("renders labels for email and password", () => {
    const wrapper = mountForm();
    expect(wrapper.find("label[for='email']").text()).toBe("Email");
    expect(wrapper.find("label[for='password']").text()).toBe("Password");
  });

  it("submit button shows 'Log In' initially", () => {
    const wrapper = mountForm();
    expect(wrapper.find("button[type='submit']").text()).toBe("Log In");
  });

  it("no error message rendered initially", () => {
    const wrapper = mountForm();
    expect(wrapper.find("p.server-error").exists()).toBe(false);
  });

  it("renders the 'Admin Login' heading", () => {
    const wrapper = mountForm();
    expect(wrapper.find("h2").text()).toBe("Admin Login");
  });
});

// ─── Submit ──────────────────────────────────────────────────────────────────

describe("AdminLoginForm — submit", () => {
  it("calls auth.signIn with the entered email and password", async () => {
    mockAuth.signIn.mockResolvedValue(undefined);
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("admin@example.com");
    await wrapper.find("input#password").setValue("password123");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(mockAuth.signIn).toHaveBeenCalledWith("admin@example.com", "password123");
  });

  it("redirects to /admin/dashboard on successful login", async () => {
    mockAuth.signIn.mockResolvedValue(undefined);
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("admin@example.com");
    await wrapper.find("input#password").setValue("pass");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/dashboard");
  });

  it("uses redirect query param for post-login navigation", async () => {
    mockAuth.signIn.mockResolvedValue(undefined);
    await router.push("/admin/login?redirect=/admin/settings");
    await router.isReady();
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("a@a.com");
    await wrapper.find("input#password").setValue("pass");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/admin/settings");
  });

  it("shows error message when signIn rejects", async () => {
    mockAuth.signIn.mockRejectedValue(new Error("Invalid credentials"));
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("bad@example.com");
    await wrapper.find("input#password").setValue("wrong");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("p.server-error").text()).toBe("Invalid credentials");
  });

  it("falls back to a generic message when the error has no message", async () => {
    mockAuth.signIn.mockRejectedValue({});
    const wrapper = mountForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("p.server-error").text()).toBe("Failed to log in");
  });

  it("clears a previous error on new submit attempt", async () => {
    mockAuth.signIn.mockRejectedValueOnce(new Error("Bad password"));
    const wrapper = mountForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("p.server-error").exists()).toBe(true);

    mockAuth.signIn.mockResolvedValue(undefined);
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("p.server-error").exists()).toBe(false);
  });
});

// ─── Loading state ───────────────────────────────────────────────────────────

describe("AdminLoginForm — loading state", () => {
  it("shows 'Logging in…' on the button during submission", async () => {
    let resolve;
    mockAuth.signIn.mockImplementation(() => new Promise((r) => { resolve = r; }));
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("a@a.com");
    await wrapper.find("input#password").setValue("pass");
    wrapper.find("form").trigger("submit"); // intentionally not awaited
    await nextTick();
    expect(wrapper.find("button[type='submit']").text()).toBe("Logging in…");
    resolve();
  });

  it("disables the submit button while loading", async () => {
    let resolve;
    mockAuth.signIn.mockImplementation(() => new Promise((r) => { resolve = r; }));
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("a@a.com");
    await wrapper.find("input#password").setValue("pass");
    wrapper.find("form").trigger("submit"); // intentionally not awaited
    await nextTick();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
    resolve();
  });

  it("re-enables the submit button after submission completes", async () => {
    mockAuth.signIn.mockResolvedValue(undefined);
    const wrapper = mountForm();
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(false);
  });
});

// ─── Failed login UX ─────────────────────────────────────────────────────────

describe("AdminLoginForm — failed login UX", () => {
  it("retains form field values after a failed login so the user can correct and retry", async () => {
    mockAuth.signIn.mockRejectedValue(new Error("Invalid credentials"));
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("test@example.com");
    await wrapper.find("input#password").setValue("wrongpass");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("input#email").element.value).toBe("test@example.com");
    expect(wrapper.find("input#password").element.value).toBe("wrongpass");
  });
});
