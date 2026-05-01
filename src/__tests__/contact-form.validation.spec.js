import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import ContactForm from "@/features/contact/components/ContactForm.vue";

vi.mock("emailjs-com", () => ({ default: { send: vi.fn().mockResolvedValue({}) } }));
vi.mock("vue-toastification", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));

const mountForm = () => mount(ContactForm);

// ─── submit button disabled state ─────────────────────────────────────────

describe("ContactForm — submit button", () => {
  it("is disabled when all fields are empty", () => {
    const wrapper = mountForm();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });

  it("is enabled when all fields are valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("Alice");
    await wrapper.find("#email").setValue("alice@example.com");
    await wrapper.find("#subject").setValue("Hello");
    await wrapper.find("#message").setValue("This is a valid message.");
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(false);
  });

  it("stays disabled when only some fields are valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("Alice");
    await wrapper.find("#email").setValue("alice@example.com");
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });
});

// ─── name field ───────────────────────────────────────────────────────────

describe("ContactForm — name validation", () => {
  it("shows required error on blur when empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows required error for whitespace-only input", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("   ");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows min-length error when name is 1 character", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("A");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/2 characters/i);
  });

  it("clears error when name is valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("Alice");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });

  it("accepts name at exactly the minimum length (2 chars)", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("Al");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });

  it("clears error after correcting an invalid value", async () => {
    const wrapper = mountForm();
    await wrapper.find("#name").setValue("A");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(true);
    await wrapper.find("#name").setValue("Alice");
    await wrapper.find("#name").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });
});

// ─── email field ──────────────────────────────────────────────────────────

describe("ContactForm — email validation", () => {
  it("shows required error on blur when empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("#email").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows required error for whitespace-only input", async () => {
    const wrapper = mountForm();
    await wrapper.find("#email").setValue("   ");
    await wrapper.find("#email").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows format error for invalid email", async () => {
    const wrapper = mountForm();
    await wrapper.find("#email").setValue("not-an-email");
    await wrapper.find("#email").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/valid email/i);
  });

  it("shows format error when domain has no dot (e.g. user@example)", async () => {
    const wrapper = mountForm();
    await wrapper.find("#email").setValue("user@example");
    await wrapper.find("#email").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/valid email/i);
  });

  it("clears error when email is valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#email").setValue("user@example.com");
    await wrapper.find("#email").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });
});

// ─── subject field ────────────────────────────────────────────────────────

describe("ContactForm — subject validation", () => {
  it("shows required error on blur when empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("#subject").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows required error for whitespace-only input", async () => {
    const wrapper = mountForm();
    await wrapper.find("#subject").setValue("   ");
    await wrapper.find("#subject").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows min-length error when subject is 2 characters", async () => {
    const wrapper = mountForm();
    await wrapper.find("#subject").setValue("Hi");
    await wrapper.find("#subject").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/3 characters/i);
  });

  it("clears error when subject is valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#subject").setValue("Hey");
    await wrapper.find("#subject").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });
});

// ─── message field ────────────────────────────────────────────────────────

describe("ContactForm — message validation", () => {
  it("shows required error on blur when empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("#message").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows required error for whitespace-only input", async () => {
    const wrapper = mountForm();
    await wrapper.find("#message").setValue("   ");
    await wrapper.find("#message").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/required/i);
  });

  it("shows min-length error when message is 9 characters", async () => {
    const wrapper = mountForm();
    await wrapper.find("#message").setValue("123456789");
    await wrapper.find("#message").trigger("blur");
    expect(wrapper.find("small.error").text()).toMatch(/10 characters/i);
  });

  it("clears error when message is valid", async () => {
    const wrapper = mountForm();
    await wrapper.find("#message").setValue("1234567890");
    await wrapper.find("#message").trigger("blur");
    expect(wrapper.find("small.error").exists()).toBe(false);
  });
});
