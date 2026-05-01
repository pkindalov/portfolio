import { describe, it, expect, vi, beforeEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import ContactForm from "@/features/contact/components/ContactForm.vue";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const sendMock = vi.hoisted(() => vi.fn());

vi.mock("emailjs-com", () => ({
  default: { send: sendMock },
}));

const toastError = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());

vi.mock("vue-toastification", () => ({
  useToast: () => ({ error: toastError, success: toastSuccess }),
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mountForm = () => mount(ContactForm);

const fillValidForm = async (wrapper) => {
  await wrapper.find("input#name").setValue("Panayot");
  await wrapper.find("input#email").setValue("p@example.com");
  await wrapper.find("input#subject").setValue("Hello there");
  await wrapper.find("textarea#message").setValue("A long enough message body here");
};

beforeEach(() => {
  sendMock.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
});

// ─── Structure ───────────────────────────────────────────────────────────────

describe("ContactForm — structure", () => {
  it("renders name, email, subject, and message fields", () => {
    const wrapper = mountForm();
    expect(wrapper.find("input#name").exists()).toBe(true);
    expect(wrapper.find("input#email").exists()).toBe(true);
    expect(wrapper.find("input#subject").exists()).toBe(true);
    expect(wrapper.find("textarea#message").exists()).toBe(true);
  });

  it("submit button is disabled when form is empty", () => {
    const wrapper = mountForm();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
  });

  it("submit button reads 'Send Message' initially", () => {
    const wrapper = mountForm();
    expect(wrapper.find("button[type='submit']").text()).toBe("Send Message");
  });
});

// ─── Validation ──────────────────────────────────────────────────────────────

describe("ContactForm — validation", () => {
  it("shows 'Name is required' error on blur when name is empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#name").trigger("blur");
    expect(wrapper.text()).toContain("Name is required");
  });

  it("shows error when name is too short (< 2 chars)", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#name").setValue("A");
    await wrapper.find("input#name").trigger("blur");
    expect(wrapper.text()).toContain("at least 2 characters");
  });

  it("shows 'Email is required' error on blur when email is empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#email").trigger("blur");
    expect(wrapper.text()).toContain("Email is required");
  });

  it("shows error for invalid email format on blur", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#email").setValue("not-an-email");
    await wrapper.find("input#email").trigger("blur");
    expect(wrapper.text()).toContain("valid email");
  });

  it("shows 'Subject is required' error on blur when subject is empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#subject").trigger("blur");
    expect(wrapper.text()).toContain("Subject is required");
  });

  it("shows 'Message is required' error on blur when message is empty", async () => {
    const wrapper = mountForm();
    await wrapper.find("textarea#message").trigger("blur");
    expect(wrapper.text()).toContain("Message is required");
  });

  it("adds error-input class to invalid fields after blur", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#name").trigger("blur");
    expect(wrapper.find("input#name").classes()).toContain("error-input");
  });

  it("removes error-input class when field is corrected", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#name").setValue("A");
    await wrapper.find("input#name").trigger("blur");
    expect(wrapper.find("input#name").classes()).toContain("error-input");

    await wrapper.find("input#name").setValue("Panayot");
    await wrapper.find("input#name").trigger("blur");
    expect(wrapper.find("input#name").classes()).not.toContain("error-input");
  });

  it("shows error when subject is too short (< 3 chars)", async () => {
    const wrapper = mountForm();
    await wrapper.find("input#subject").setValue("Hi");
    await wrapper.find("input#subject").trigger("blur");
    expect(wrapper.text()).toContain("at least 3 characters");
  });

  it("shows error when message is too short (< 10 chars)", async () => {
    const wrapper = mountForm();
    await wrapper.find("textarea#message").setValue("Short");
    await wrapper.find("textarea#message").trigger("blur");
    expect(wrapper.text()).toContain("at least 10 characters");
  });

  it("enables submit button when all fields are valid", async () => {
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await nextTick();
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(false);
  });
});

// ─── Submit ──────────────────────────────────────────────────────────────────

describe("ContactForm — submit", () => {
  it("shows error toast without calling emailjs when form is invalid", async () => {
    const wrapper = mountForm();
    await wrapper.find("form").trigger("submit");
    expect(toastError).toHaveBeenCalledWith("Please fix the errors before submitting.");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("calls emailjs.send once with form values on valid submit", async () => {
    sendMock.mockResolvedValue({});
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(sendMock).toHaveBeenCalledOnce();
    const [, , templateParams] = sendMock.mock.calls[0];
    expect(templateParams.name).toBe("Panayot");
    expect(templateParams.email).toBe("p@example.com");
  });

  it("shows success toast after successful send", async () => {
    sendMock.mockResolvedValue({});
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(toastSuccess).toHaveBeenCalled();
  });

  it("shows error toast when emailjs.send rejects", async () => {
    sendMock.mockRejectedValue({ text: "Service unavailable" });
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(toastError).toHaveBeenCalled();
  });

  it("shows 'Sending...' on the button during submission", async () => {
    let resolvePromise;
    sendMock.mockImplementation(() => new Promise((resolve) => { resolvePromise = resolve; }));
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    expect(wrapper.find("button[type='submit']").text()).toBe("Sending...");
    resolvePromise({});
  });

  it("disables submit button while sending", async () => {
    let resolvePromise;
    sendMock.mockImplementation(() => new Promise((resolve) => { resolvePromise = resolve; }));
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    expect(wrapper.find("button[type='submit']").element.disabled).toBe(true);
    resolvePromise({});
  });

  it("clears form fields after successful send", async () => {
    sendMock.mockResolvedValue({});
    const wrapper = mountForm();
    await fillValidForm(wrapper);
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("input#name").element.value).toBe("");
    expect(wrapper.find("input#email").element.value).toBe("");
  });
});
