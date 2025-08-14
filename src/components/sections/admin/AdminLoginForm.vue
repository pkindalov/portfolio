<script setup>
import { reactive, ref } from 'vue'
import  {supabase} from "@/supabase.js";
import router from "@/router/index.js";

const form = reactive({
  email: '',
  password: '',
})
const error = ref('')

async function login() {
  error.value = '' // reset error

  const { data, error: supabaseError } = await supabase.auth.signInWithPassword({
    email: form.email,
    password: form.password,
  })

  if (supabaseError) {
    error.value = supabaseError.message || 'Failed to login'
  } else {
    error.value = ''
    router.push('/');
    // TODO: Redirect or set logged-in state, e.g. router.push or emit event
  }
}
</script>

<template>
  <div class="admin-page">
    <div class="admin-card">
      <h2 class="section-title">Admin Login</h2>

      <form @submit.prevent="login" class="admin-form" novalidate>
        <div class="form-group">
          <label for="email">Email</label>
          <input
              id="email"
              v-model="form.email"
              type="email"
              required
              autocomplete="username"
          />
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <input
              id="password"
              v-model="form.password"
              type="password"
              required
              autocomplete="current-password"
          />
        </div>

        <button type="submit" class="primary-button">Log In</button>

        <p v-if="error" class="error server-error">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<style scoped>
/* page layout */
.admin-page {
  min-height: calc(100vh - 5rem); /* leaves space for fixed navbar if any */
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 1rem;
}

/* card */
.admin-card {
  width: 100%;
  max-width: 460px;
  background: var(--card-bg);
  border-radius: var(--border-radius);
  padding: 2rem;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-color);
}

/* tighten the section title a bit for the card */
.admin-card .section-title {
  font-size: 1.5rem;
  margin-bottom: 1.25rem;
}

/* reuse .form-group global rules; tweak inputs inside admin card */
.admin-card .form-group input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: calc(var(--border-radius) / 1.6);
  transition: var(--transition);
  font-size: 0.95rem;
  background: transparent;
}

/* focus style — consistent with global look */
.admin-card .form-group input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.06);
}

/* full-width primary button and spacing */
.admin-card .primary-button {
  width: 100%;
  padding: 0.75rem;
  margin-top: 1rem;
  display: inline-flex;
  justify-content: center;
}

/* error text */
.server-error {
  color: red;
  font-size: 0.9rem;
  margin-top: 0.75rem;
}

/* small responsive tweaks */
@media (max-width: 420px) {
  .admin-card {
    padding: 1.25rem;
  }

  .admin-card .section-title {
    font-size: 1.25rem;
  }
}
</style>
