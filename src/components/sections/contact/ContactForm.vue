<script setup>
import { reactive, ref } from "vue";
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

const validateField = function (field) {
  switch (field) {
    case "name":
      if (!form.name.trim()) {
        errors.name = "Name is required.";
      } else if (form.name.length < 2) {
        errors.name = "Name must be at least 2 characters.";
      } else {
        errors.name = "";
      }
      break;

    case "email":
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!form.email.trim()) {
        errors.email = "Email is required.";
      } else if (!emailRegex.test(form.email)) {
        errors.email = "Enter a valid email address.";
      } else {
        errors.email = "";
      }
      break;

    case "subject":
      if (!form.subject.trim()) {
        errors.subject = "Subject is required.";
      } else if (form.subject.length < 3) {
        errors.subject = "Subject must be at least 3 characters.";
      } else {
        errors.subject = "";
      }
      break;

    case "message":
      if (!form.message.trim()) {
        errors.message = "Message is required.";
      } else if (form.message.length < 10) {
        errors.message = "Message must be at least 10 characters.";
      } else {
        errors.message = "";
      }
      break;
  }
};

const validate = function () {
  let isValid = true;
  Object.keys(form).forEach((field) => {
    validateField(field);
    if (errors[field]) isValid = false;
  });
  return isValid;
};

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

    <button type="submit" class="primary-button" :disabled="isSubmitting">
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

.form-group input,
.form-group textarea {
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  transition: var(--transition);
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
}

.error {
  color: red;
  font-size: 0.85rem;
}

.error-input {
  border-color: red;
}

.primary-button[disabled] {
  background-color: #ccc;
  cursor: not-allowed;
}
</style>
