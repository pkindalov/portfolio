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

    <!-- quick list of existing categories with Edit/Delete -->
    <div v-if="categoryList.length" class="list">
      <h2>Existing categories</h2>

      <ul>
        <li v-for="c in categoryList" :key="c.id" class="category-row">
          <template v-if="editingId === c.id">
            <input v-model="editName" class="edit-input" />
            <button @click="saveEdit(c.id)" :disabled="editSaving">
              {{ editSaving ? "Saving…" : "Save" }}
            </button>
            <button @click="cancelEdit" class="muted">Cancel</button>
            <span class="row-error" v-if="rowError">{{ rowError }}</span>
          </template>
          <template v-else>
            <span class="cat-name">{{ c.name }}</span>
            <div class="row-actions">
              <button @click="startEdit(c)" class="small">Edit</button>
              <button
                @click="confirmDelete(c)"
                class="small danger"
                :disabled="deleteLoadingId === c.id"
              >
                {{ deleteLoadingId === c.id ? "Deleting…" : "Delete" }}
              </button>
            </div>
          </template>
        </li>
      </ul>

      <!-- pagination controls -->
      <div class="pagination" v-if="categoriesStore.total > 0">
        <div class="page-info">
          Showing {{ categoriesStore.from }}–{{ categoriesStore.to }} of
          {{ categoriesStore.total }}
        </div>

        <div class="controls">
          <button @click="prevPage" :disabled="categoriesStore.page <= 1">
            Prev
          </button>

          <!-- page number buttons only when more than 1 page -->
          <template v-if="totalPages > 1">
            <button
              v-for="p in pageNumbers"
              :key="p"
              @click="goToPage(p)"
              :class="{ active: p === categoriesStore.page }"
            >
              {{ p }}
            </button>
          </template>

          <button
            @click="nextPage"
            :disabled="categoriesStore.page >= totalPages"
          >
            Next
          </button>

          <label class="perpage">
            Per page
            <select
              v-model.number="perPageLocal"
              @change="changePerPage"
              class="perpage-select"
            >
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
            </select>
          </label>
        </div>
      </div>
    </div>

    <!-- Delete confirmation modal -->
    <div
      v-if="showDeleteModal"
      class="modal-backdrop"
      @click.self="cancelDelete"
    >
      <div class="modal">
        <h3>Delete category</h3>
        <p>
          Are you sure you want to delete "<strong>{{
            pendingDeleteCat?.name
          }}</strong
          >"? This cannot be undone.
        </p>

        <div class="modal-actions">
          <button @click="doDelete" :disabled="deleteLoading">
            {{ deleteLoading ? "Deleting…" : "Yes, delete" }}
          </button>
          <button @click="cancelDelete" :disabled="deleteLoading" class="muted">
            Cancel
          </button>
        </div>

        <p v-if="rowError" class="row-error">{{ rowError }}</p>
      </div>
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
const categoriesStore = useCategoriesStore();

const name = ref("");
const saving = ref(false);
const error = ref(null);
const success = ref(null);

const editingId = ref(null);
const editName = ref("");
const editSaving = ref(false);
const rowError = ref(null);
const deleteLoadingId = ref(null);

const showDeleteModal = ref(false);
const pendingDeleteCat = ref(null);
const deleteLoading = ref(false);

const categoryList = computed(() => categoriesStore.categories ?? []);
const isAdmin = computed(() => auth.isAdmin);

// pagination helpers
const perPageLocal = ref(categoriesStore.perPage);
const totalPages = computed(() => categoriesStore.totalPages);
const pageNumbers = computed(() => {
  const pages = [];
  const total = totalPages.value;
  const current = categoriesStore.page;
  // simple page window of max 7 items (can be adjusted)
  const maxButtons = 7;
  let start = Math.max(1, current - Math.floor(maxButtons / 2));
  let end = Math.min(total, start + maxButtons - 1);
  if (end - start + 1 < maxButtons) start = Math.max(1, end - maxButtons + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
});

onMounted(async () => {
  if (!auth.initialized) {
    await auth.init();
  }
  if (!isAdmin.value) {
    return router.replace({ name: "Home" });
  }
  // initial load (uses store.page/perPage defaults)
  await categoriesStore.fetchAll(categoriesStore.page, categoriesStore.perPage);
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
    const { data, error: err } = await categoriesStore.create(trimmed);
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

/* --- Edit flow --- */
function startEdit(cat) {
  editingId.value = cat.id;
  editName.value = cat.name;
  rowError.value = null;
}

function cancelEdit() {
  editingId.value = null;
  editName.value = "";
  rowError.value = null;
}

async function saveEdit(id) {
  rowError.value = null;
  const trimmed = (editName.value ?? "").trim();
  if (!trimmed) {
    rowError.value = "Name required.";
    return;
  }
  editSaving.value = true;
  try {
    const { data, error: err } = await categoriesStore.update(id, trimmed);
    if (err) {
      rowError.value = err?.message ?? String(err);
      return;
    }
    editingId.value = null;
    editName.value = "";
  } catch (e) {
    rowError.value = e?.message ?? String(e);
  } finally {
    editSaving.value = false;
  }
}

/* --- Delete flow (soft modal) --- */
function confirmDelete(cat) {
  pendingDeleteCat.value = cat;
  rowError.value = null;
  showDeleteModal.value = true;
}

function cancelDelete() {
  showDeleteModal.value = false;
  pendingDeleteCat.value = null;
  rowError.value = null;
}

async function doDelete() {
  if (!pendingDeleteCat.value) return;
  deleteLoading.value = true;
  rowError.value = null;
  deleteLoadingId.value = pendingDeleteCat.value.id;
  try {
    const { data, error: err } = await categoriesStore.remove(
      pendingDeleteCat.value.id,
    );
    if (err) {
      const msg = err.message ?? err;
      rowError.value = msg;
      return;
    }
    showDeleteModal.value = false;
    pendingDeleteCat.value = null;
  } catch (e) {
    rowError.value = e?.message ?? String(e);
  } finally {
    deleteLoading.value = false;
    deleteLoadingId.value = null;
  }
}

/* --- pagination controls --- */
function prevPage() {
  if (categoriesStore.page <= 1) return;
  categoriesStore.goToPage(categoriesStore.page - 1);
}
function nextPage() {
  if (categoriesStore.page >= totalPages.value) return;
  categoriesStore.goToPage(categoriesStore.page + 1);
}
function goToPage(p) {
  if (p === categoriesStore.page) return;
  categoriesStore.goToPage(p);
}
function changePerPage() {
  categoriesStore.setPerPage(perPageLocal.value);
}
</script>

<style scoped>
/* (styles mostly same as before) */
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
input[type="text"],
.edit-input {
  padding: 0.5rem;
  border-radius: 6px;
  border: 1px solid #ddd;
}
.actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-top: 0.25rem;
}
button {
  padding: 0.45rem 0.75rem;
  border-radius: 6px;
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

.list {
  margin-top: 6rem;
}
.category-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.45rem 0;
  border-bottom: 1px solid #f0f0f0;
}
.cat-name {
  font-weight: 500;
}
.row-actions {
  display: flex;
  gap: 0.5rem;
}
.small {
  padding: 0.25rem 0.5rem;
  font-size: 0.9rem;
}
.danger {
  background: #fff4f4;
  border-color: #f1c0c0;
  color: #8b1f1f;
}
.row-error {
  color: #c0392b;
  margin-left: 1rem;
  font-size: 0.9rem;
}
.success {
  color: #1e7e34;
  margin-top: 0.5rem;
}

/* Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1200;
}
.modal {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  max-width: 420px;
  width: 90%;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}
.modal-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
}

/* Pagination */
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px dashed #eee;
}
.controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.controls button {
  min-width: 36px;
}
.controls button.active {
  background: #111;
  color: #fff;
}
.perpage {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: 1rem;
}

.perpage-select {
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
  border: 1px solid #ccc;
  background: #f9fafb;
  cursor: pointer;
  font-size: 0.95rem;
  appearance: none; /* remove native arrow in some browsers */
  -webkit-appearance: none;
  -moz-appearance: none;
}

/* keep hover/focus consistent with buttons */
.perpage-select:hover {
  background: #eef2f6;
}
.perpage-select:focus {
  outline: 2px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.08);
}

/* keep active page button style */
.controls button.active {
  background: #111;
  color: #fff;
}
.page-info {
  font-size: 0.95rem;
  color: #555;
}
</style>
