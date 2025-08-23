<template>
  <section class="admin-create-category">
    <h1>Create Project Category</h1>

    <form @submit.prevent="onSubmit" class="form">
      <label>
        Name
        <input v-model="name" type="text" placeholder="e.g. general" />
      </label>

      <div class="actions">
        <button type="submit" :disabled="saving || !name.trim()">
          {{ saving ? "Creating…" : "Create Category" }}
        </button>
        <button type="button" @click="reset" class="muted">Reset</button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">Category created: {{ success.name }}</p>
    </form>

    <!-- quick list of existing categories -->
    <div v-if="categoryList.length" class="list">
      <h2>Existing categories</h2>
      <ul>
        <li v-for="c in categoryList" :key="c.id">{{ c.name }}</li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useCategoriesStore } from "@/stores/categories";

const auth = useAuthStore();
const router = useRouter();
const categories = useCategoriesStore();

const name = ref("");
const saving = ref(false);
const error = ref(null);
const success = ref(null);

const categoryList = computed(() => categories.categories ?? []);
const isAdmin = computed(() => auth.isAdmin);

// Helpful debug (log boolean)
console.debug("[AdminCreateCategory] isAdmin:", isAdmin.value);

onMounted(async () => {
  // ensure auth store initialized
  if (!auth.initialized) {
    await auth.init();
  }
  // redirect if not admin (router meta guard also exists)
  if (!isAdmin.value) {
    return router.replace({ name: "Home" });
  }
  // fetch categories for the list
  await categories.fetchAll();
});

async function onSubmit() {
  error.value = null;
  success.value = null;
  const trimmed = (name.value ?? "").trim();
  if (!trimmed) {
    error.value = "Name required.";
    return;
  }

  saving.value = true;
  try {
    const { data, error: err } = await categories.create(trimmed);
    if (err) {
      error.value = err?.message ?? String(err);
      return;
    }
    success.value = data;
    name.value = "";
  } catch (e) {
    error.value = e?.message ?? String(e);
  } finally {
    saving.value = false;
  }
}

function reset() {
  name.value = "";
  error.value = null;
  success.value = null;
}
</script>

<style scoped>
.admin-create-category {
  padding: 1.5rem;
  max-width: 700px;
  margin: 8rem auto;
}
h1,
h2 {
  padding-bottom: 2rem;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-weight: 600;
}
input[type="text"] {
  padding: 0.5rem;
  border-radius: 6px;
  border: 1px solid #ddd;
}
.actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
button {
  padding: 0.5rem 1rem;
  border-radius: 8px;
  border: 1px solid #ccc;
  background: #f9fafb;
  cursor: pointer;
}
button[disabled] {
  opacity: 0.6;
  cursor: not-allowed;
}
.muted {
  background: transparent;
  border: 1px dashed #eee;
}
.error {
  color: #c0392b;
  margin-top: 0.5rem;
}
.success {
  color: #1e7e34;
  margin-top: 0.5rem;
}
.list {
  margin-top: 6rem;
}
</style>
