<script setup>
import { reactive } from "vue";
import FormField from "./FormField.vue";
import emailjs from "emailjs-com";
import { useToast } from "vue-toastification";

const toast = useToast();
const serviceID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const templateID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

const form = reactive({ name: "", email: "", subject: "", message: "" });
function submit() {
  emailjs
    .send(
      serviceID,
      templateID,
      {
        name: form.name,
        email: form.email,
        subject: form.subject,
        message: form.message,
      },
      publicKey
    )
    .then(() => {
      toast.success("📬 Message sent successfully!");
      Object.keys(form).forEach((k) => (form[k] = ""));
    })
    .catch((err) => {
      console.error(err);
      toast.error("❌ Failed to send: " + err.text);
    });
}
</script>

<template>
  <form class="contact-form" @submit.prevent="submit">
    <FormField id="name" label="Name">
      <input id="name" v-model="form.name" type="text" required />
    </FormField>

    <FormField id="email" label="Email">
      <input id="email" v-model="form.email" type="email" required />
    </FormField>

    <FormField id="subject" label="Subject">
      <input id="subject" v-model="form.subject" type="text" required />
    </FormField>

    <FormField id="message" label="Message">
      <textarea
        id="message"
        v-model="form.message"
        rows="5"
        required
      ></textarea>
    </FormField>

    <button type="submit" class="primary-button">Send Message</button>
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
/* .primary-button:hover {
  background-color: var(--primary-color-hover);
} */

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
</style>
