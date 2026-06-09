<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/features/admin/stores/auth";
import { useCategoriesStore } from "@/features/projects/stores/categories";
import DOMPurify from "dompurify";

const auth = useAuthStore();
const router = useRouter();
const categoriesStore = useCategoriesStore();

const name = ref("");
const description = ref("");
const saving = ref(false);
const error = ref(null);
const success = ref(null);

const editingId = ref(null);
const editName = ref("");
const editDescription = ref("");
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
  const nameTrimmed = (name.value ?? "").trim();
  const descriptionTrimmed = (DOMPurify.sanitize(description.value) ?? "").trim();
  if (!nameTrimmed) {
    error.value = "Name required.";
    return;
  }

  saving.value = true;
  try {
    const { data, error: err } = await categoriesStore.create({name: nameTrimmed, description: descriptionTrimmed});
    if (err) {
      error.value = err?.message ?? String(err);
      return;
    }
    success.value = data;
    name.value = "";
    description.value = "";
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
  editDescription.value = cat.description;
  rowError.value = null;
}

function cancelEdit() {
  editingId.value = null;
  editName.value = "";
  editDescription.value = "";
  rowError.value = null;
}

async function saveEdit(id) {
  rowError.value = null;
  const trimmedName = (editName.value ?? "").trim();
  const trimmedDescription = (DOMPurify.sanitize(editDescription.value) ?? "").trim();
  if (!trimmedName) {
    rowError.value = "Name required.";
    return;
  }
  editSaving.value = true;
  try {
    const { data, error: err } = await categoriesStore.update({id, name: trimmedName, description: trimmedDescription});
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

<template>
  <section class="admin-create-category">
    <h1>Create Project Category</h1>

    <form @submit.prevent="onSubmit" class="form">
      <label>
        Name
        <input v-model="name" type="text" placeholder="e.g. general" />
      </label>
      <label>
        Description
        <input v-model="description" type="text" placeholder="Short description" />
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
            <input v-model="editDescription" class="edit-input" />
            <button @click="saveEdit(c.id)" :disabled="editSaving" class="small">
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
          <button @click="doDelete" :disabled="deleteLoading" class="muted">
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
<style scoped>

.admin-create-category {
  --surface: #ffffff;
  --muted: #6b7280;
  --border: #e6e9ee;
  --accent: #0ea5e9;
  --danger: #ef4444;
  --success: #16a34a;
  --radius: 10px;
  --shadow-lg: 0 8px 24px rgba(13, 28, 41, 0.06);
  --shadow-sm: 0 4px 10px rgba(2, 6, 23, 0.04);

  max-width: 47.5rem;
  margin: 4.5rem auto;
  padding: 1.25rem;
  box-sizing: border-box;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto,
  "Helvetica Neue", Arial;
  color: #111827;
  background: transparent;
}

/* ---------------------------
   Headings
   --------------------------- */
.admin-create-category h1 {
  margin: 0 0 0.75rem;
  font-size: 1.5rem;
  line-height: 1.15;
}
.admin-create-category h2 {
  margin: 1.5rem 0 0.5rem;
  font-size: 1.125rem;
  color: var(--muted);
}

/* ---------------------------
   Form container
   --------------------------- */
.form {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  box-shadow: var(--shadow-lg);
  box-sizing: border-box;
}

/* Label + input */
label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-weight: 600;
  font-size: 0.95rem;
  color: #111827;
}

input[type="text"],
.edit-input {
  padding: 0.6rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--border);
  font-size: 0.95rem;
  background: #fff;
  transition: box-shadow 120ms ease, border-color 120ms ease;
  width: 100%;
  box-sizing: border-box;
}
input[type="text"]::placeholder {
  color: #9ca3af;
}

/* Focus styles for accessibility */
input[type="text"]:focus,
.edit-input:focus,
.perpage-select:focus,
button:focus {
  outline: none;
  box-shadow: 0 0 0 4px rgba(14,165,233,0.12);
  border-color: var(--accent);
}

/* ---------------------------
   Actions (form buttons)
   --------------------------- */
.actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-top: 0.25rem;
  flex-wrap: wrap;
}

/* Primary submit */
.actions > button[type="submit"],
button[type="submit"] {
  background: linear-gradient(180deg, var(--accent), #0891b2);
  color: #fff;
  border: none;
  padding: 0.55rem 0.9rem;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: transform 100ms ease, box-shadow 120ms ease, opacity 120ms;
  min-height: 2.5rem;
}
.actions > button[type="submit"]:hover:not([disabled]) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(14,165,233,0.16);
}
.actions > button[type="submit"][disabled] {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* Secondary / muted button */
button.muted {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--muted);
  padding: 0.45rem 0.75rem;
  border-radius: 8px;
  cursor: pointer;
}

/* Messages */
.error {
  color: var(--danger);
  font-size: 0.95rem;
  margin: 0.25rem 0 0;
}
.success {
  color: var(--success);
  font-size: 0.95rem;
  margin: 0.25rem 0 0;
}

/* ---------------------------
   Existing categories list
   --------------------------- */
.list {
  margin-top: 1.5rem;
}
.list ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

/* row */
.category-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.55rem 0;
  border-bottom: 1px solid var(--border);
  min-height: 3rem;
  box-sizing: border-box;
}

/* stack row on small screens */
@media (max-width: 620px) {
  .category-row {
    flex-direction: column;
    align-items: stretch;
    gap: 0.6rem;
  }
}

/* name and actions */
.cat-name {
  font-weight: 600;
  color: #111827;
  flex: 1 1 auto;
  min-width: 0;
  word-break: break-word;
}
.row-actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  justify-content: flex-end;
  flex: 0 0 auto;
}

/* small action buttons */
.small {
  padding: 0.38rem 0.6rem;
  font-size: 0.88rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: #fff;
  cursor: pointer;
  min-height: 2.125rem;
}
.small:hover {
  transform: translateY(-1px);
  transition: transform 120ms ease;
}
/* danger */
.small.danger {
  background: linear-gradient(180deg,#fff4f4,#ffecec);
  border-color: #f5c2c2;
  color: #8b1f1f;
}

/* edit input */
.edit-input {
  padding: 0.45rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  font-size: 0.95rem;
  min-width: 0;
  flex: 1 1 auto;
}
.row-error {
  color: var(--danger);
  font-size: 0.9rem;
  margin-left: 0.5rem;
}

/* ---------------------------
   Pagination (modern + improved per-page)
   --------------------------- */

/* container */
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 0.75rem;
  border-top: 1px solid var(--border);
  background: rgba(255,255,255,0.6);
  border-radius: 12px;
  box-sizing: border-box;
  flex-wrap: wrap;
}

/* page info (left) */
.pagination .page-info {
  color: var(--muted);
  font-size: 0.95rem;
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-right: 0.5rem;
}

/* controls group (right) */
.controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 0 0 auto;
  background: rgba(15, 23, 42, 0.03);
  padding: 0.375rem;
  border-radius: 999px;
  box-shadow: 0 6px 14px rgba(2,6,23,0.03);
  -webkit-overflow-scrolling: touch;
}

/* page buttons — pill style */
.controls button {
  appearance: none;
  background: transparent;
  border: 0;
  padding: 0.5rem 0.625rem;
  min-width: 2.375rem;
  height: 2.375rem;
  line-height: 1;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
  color: #111827;
  transition: background 120ms ease, transform 100ms ease;
}

/* hover / focus */
.controls button:hover:not([disabled]),
.controls button:focus {
  background: rgba(14,165,233,0.08);
  transform: translateY(-2px);
  outline: none;
}

/* disabled */
.controls button[disabled] {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  background: transparent;
}

/* active page */
.controls button.active {
  background: linear-gradient(180deg, var(--accent), #0891b2);
  color: #fff;
  box-shadow: 0 8px 20px rgba(14,165,233,0.16);
  transform: none;
}

/* per-page block: visually separated */
.perpage {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: 0.9rem;
  padding-left: 0.9rem;
  border-left: 1px solid var(--border);
  height: 2.25rem;
  border-radius: 6px;
  background: rgba(250, 250, 251, 0.6);
}

/* select */
.perpage-select {
  padding: 0.36rem 0.6rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: #fff;
  cursor: pointer;
  font-size: 0.95rem;
  appearance: none;
  min-width: 4.5rem;
  text-align: center;
}

/* perpage label text (keeps it compact) */
.perpage::before {
  content: "Per page";
  color: var(--muted);
  font-weight: 600;
  font-size: 0.85rem;
  opacity: 0.9;
}

/* hover/focus */
.perpage-select:hover { background: #f8fafc; }
.perpage-select:focus {
  box-shadow: 0 0 0 5px rgba(14,165,233,0.08);
  border-color: var(--accent);
  outline: none;
}

/* mobile behavior: stack and center */
@media (max-width: 640px) {
  .pagination {
    padding: 0.625rem;
    gap: 0.625rem;
    align-items: stretch;
    flex-direction: column;
  }

  .pagination .page-info {
    order: 1;
    text-align: center;
    white-space: normal;
    overflow: visible;
  }

  .controls {
    order: 2;
    justify-content: center;
    width: 100%;
    background: transparent;
    padding: 0.375rem 0;
    box-shadow: none;
  }

  .controls button {
    min-width: 3rem;
    height: 2.75rem;
    padding: 0.625rem 0.75rem;
  }

  .perpage {
    order: 3;
    width: 100%;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    margin-left: 0;
    background: transparent;
    border-left: none;
    box-shadow: none;
  }

  .perpage::before { content: "Show"; }

  .perpage-select { min-width: 7.5rem; text-align: right; }
}

/* tiny screens: allow horizontal scroll for controls */
@media (max-width: 380px) {
  .controls {
    overflow-x: auto;
    gap: 0.375rem;
    padding: 0.375rem 0.5rem;
  }
  .controls::-webkit-scrollbar { height: 6px; }
  .controls::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.06); border-radius: 6px; }
}

/* ---------------------------
   Modal
   --------------------------- */
.modal-backdrop {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(2,6,23,0.5);
  z-index: 1400;
  padding: 1rem;
  box-sizing: border-box;
}
.modal {
  width: 100%;
  max-width: 32.5rem;
  background: var(--surface);
  border-radius: 12px;
  padding: 1rem;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border);
}
.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 0.75rem;
}

/* ---------------------------
   Utilities
   --------------------------- */
button {
  -webkit-tap-highlight-color: transparent;
}
button[disabled],
.perpage-select[disabled] {
  opacity: 0.6;
  cursor: not-allowed;
}

/* mobile: stack action buttons */
@media (max-width: 440px) {
  .admin-create-category { padding: 0.9rem; margin: 2.5rem auto; }
  .actions { justify-content: stretch; }
  .actions > button[type="submit"] { width: 100%; }
  .actions > button.muted { width: 100%; }
  .row-actions { justify-content: flex-start; gap: 0.5rem; }
}
</style>


