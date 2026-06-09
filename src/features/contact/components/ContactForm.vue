<script setup>
import { reactive, ref, computed } from "vue";
import FormField from "./FormField.vue";
import emailjs from "emailjs-com";
import { useToast } from "vue-toastification";

const toast = useToast();
const serviceID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const templateID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

const form = reactive({ name: "", email: "", subject: "", message: "" });
const errors = reactive({ name: "", email: "", subject: "", message: "" });
const isSubmitting = ref(false);

const rules = {
  name: (value) => {
    if (!value.trim()) return "Name is required.";
    if (value.length < 2) return "Name must be at least 2 characters.";
    return "";
  },
  email: (value) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value.trim()) return "Email is required.";
    if (!emailRegex.test(value)) return "Enter a valid email address.";
    return "";
  },
  subject: (value) => {
    if (!value.trim()) return "Subject is required.";
    if (value.length < 3) return "Subject must be at least 3 characters.";
    return "";
  },
  message: (value) => {
    if (!value.trim()) return "Message is required.";
    if (value.length < 10) return "Message must be at least 10 characters.";
    return "";
  },
};

const validateField = function (field) {
  errors[field] = rules[field](form[field]);
};

const validate = function () {
  let isValid = true;
  Object.keys(form).forEach((field) => {
    validateField(field);
    if (errors[field]) isValid = false;
  });
  return isValid;
};

const isFormValid = computed(() => {
  return Object.keys(form).every((field) => {
    return rules[field](form[field]) === "";
  });
});

const submit = function () {
  if (!validate()) {
    toast.error("Please fix the errors before submitting.");
    return;
  }

  isSubmitting.value = true;

  emailjs
    .send(serviceID, templateID, { ...form }, publicKey)
    .then(() => {
      toast.success("📬 Message sent successfully!");
      Object.keys(form).forEach((k) => (form[k] = ""));
    })
    .catch((err) => {
      console.error(err);
      toast.error("❌ Failed to send: " + err.text);
    })
    .finally(() => {
      isSubmitting.value = false;
    });
};
</script>

<template>
  <form class="contact-form" @submit.prevent="submit">
    <FormField id="name" label="Name">
      <input
        id="name"
        v-model="form.name"
        type="text"
        :class="{ 'error-input': errors.name }"
        @blur="validateField('name')"
      />
      <small v-if="errors.name" class="error">{{ errors.name }}</small>
    </FormField>

    <FormField id="email" label="Email">
      <input
        id="email"
        v-model="form.email"
        type="email"
        :class="{ 'error-input': errors.email }"
        @blur="validateField('email')"
      />
      <small v-if="errors.email" class="error">{{ errors.email }}</small>
    </FormField>

    <FormField id="subject" label="Subject">
      <input
        id="subject"
        v-model="form.subject"
        type="text"
        :class="{ 'error-input': errors.subject }"
        @blur="validateField('subject')"
      />
      <small v-if="errors.subject" class="error">{{ errors.subject }}</small>
    </FormField>

    <FormField id="message" label="Message">
      <textarea
        id="message"
        v-model="form.message"
        rows="5"
        :class="{ 'error-input': errors.message }"
        @blur="validateField('message')"
      ></textarea>
      <small v-if="errors.message" class="error">{{ errors.message }}</small>
    </FormField>

    <button
      type="submit"
      class="primary-button"
      :disabled="isSubmitting || !isFormValid"
    >
      {{ isSubmitting ? "Sending..." : "Send Message" }}
    </button>
  </form>
</template>

<style scoped>
.contact-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.primary-button {
  padding: 0.75rem 1.5rem;
  background-color: var(--primary-color);
  color: white;
  border: none;
  border-radius: var(--border-radius);
  cursor: pointer;
  transition: var(--transition);
}
.primary-button:hover {
  opacity: 0.88;
  transform: translateY(-1px);
}

input,
textarea {
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  transition: var(--transition);
  width: 100%;
  font: inherit;
}

input:focus,
textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
}

.error {
  color: var(--color-error, #c0392b);
  font-size: 0.85rem;
}

.error-input {
  border-color: var(--color-error, #c0392b);
}

.primary-button[disabled] {
  background-color: var(--border-color);
  cursor: not-allowed;
}
</style>
