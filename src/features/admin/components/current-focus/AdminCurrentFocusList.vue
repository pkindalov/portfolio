<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useCurrentFocusStore } from "@/features/current-focus/stores/currentFocus.js";

const stripHtml = (html) => {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
};

const router = useRouter();
const store = useCurrentFocusStore();

const showDeleteModal = ref(false);
const focusToDelete = ref(null);
const currentPage = ref(1);
const itemsPerPage = ref(10);

const totalPages = computed(() =>
  Math.max(1, Math.ceil(store.totalItems / itemsPerPage.value))
);

const visiblePageNumbers = computed(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  const maxButtons = 7;
  if (total <= maxButtons) return Array.from({ length: total }, (_, i) => i + 1);
  let start = Math.max(1, current - 3);
  let end = Math.min(total, current + 3);
  if (start === 1) end = Math.min(total, maxButtons);
  if (end === total) start = Math.max(1, total - maxButtons + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

const STATUS_LABELS = { active: "Active", paused: "Paused", completed: "Completed" };

onMounted(() => {
  store.fetchFocusesAdmin(currentPage.value, itemsPerPage.value);
});

watch(itemsPerPage, () => {
  if (currentPage.value === 1) {
    store.fetchFocusesAdmin(1, itemsPerPage.value);
  } else {
    currentPage.value = 1;
  }
});

watch(currentPage, () => {
  store.fetchFocusesAdmin(currentPage.value, itemsPerPage.value);
});

function goCreate() {
  router.push("/admin/current-focus/create");
}

function goEdit(id) {
  router.push(`/admin/current-focus/${id}/edit`);
}

function promptDelete(focus) {
  focusToDelete.value = focus;
  showDeleteModal.value = true;
}

function cancelDelete() {
  focusToDelete.value = null;
  showDeleteModal.value = false;
}

async function confirmDelete() {
  if (!focusToDelete.value) return;
  showDeleteModal.value = false;
  const res = await store.deleteFocus(focusToDelete.value);
  focusToDelete.value = null;
  if (res.ok) {
    const lastPage = Math.max(1, Math.ceil(store.totalItems / itemsPerPage.value));
    if (currentPage.value > lastPage) {
      currentPage.value = lastPage; // watch(currentPage) will re-fetch
    } else {
      store.fetchFocusesAdmin(currentPage.value, itemsPerPage.value);
    }
  }
}
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <h3 class="section-title no-margin">Current Focus</h3>
        <button class="primary-button create-btn" @click="goCreate">+ Add focus</button>
      </div>

      <div v-if="store.isLoading" class="muted">Loading…</div>
      <div v-else-if="store.loadingError" class="muted">{{ store.loadingError }}</div>
      <div v-else-if="!store.focuses.length" class="muted">No focus items found.</div>
      <div v-else class="focus-list">
        <div
          v-for="focus in store.focuses"
          :key="focus.id"
          class="focus-card-admin"
        >
          <div class="cover-area">
            <img v-if="focus.image_url" :src="focus.image_url" class="cover-thumb" :alt="focus.title" />
            <div v-else class="no-cover">No image</div>
          </div>

          <div class="card-body">
            <div class="meta">
              <strong class="title">{{ focus.title }}</strong>
              <span class="status-badge" :class="focus.status">{{ STATUS_LABELS[focus.status] ?? focus.status }}</span>
            </div>
            <p class="desc muted">{{ stripHtml(focus.description) }}</p>
            <div class="progress-row">
              <div class="progress-bar-wrapper">
                <div class="progress-bar-fill" :style="{ width: focus.progress + '%' }"></div>
              </div>
              <span class="progress-label muted">{{ focus.progress }}%</span>
            </div>
            <div class="card-actions">
              <button class="outline-button" @click="goEdit(focus.id)">Edit</button>
              <button
                class="outline-button"
                :disabled="store.deletingId === focus.id"
                @click="promptDelete(focus)"
              >
                <span v-if="store.deletingId === focus.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="store.totalItems > itemsPerPage" class="pagination-wrap">
        <div class="pagination">
          <button class="outline-button" :disabled="currentPage === 1" @click="currentPage = Math.max(1, currentPage - 1)">Prev</button>
          <button
            v-for="pageNumber in visiblePageNumbers"
            :key="pageNumber"
            :class="['outline-button page-btn', { 'active-page': pageNumber === currentPage }]"
            @click="currentPage = pageNumber"
          >{{ pageNumber }}</button>
          <button class="outline-button" :disabled="currentPage >= totalPages" @click="currentPage = Math.min(totalPages, currentPage + 1)">Next</button>
          <div class="muted pagination-info">Page {{ currentPage }} / {{ totalPages }} — {{ store.totalItems }} items</div>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal">
        <h4>Delete focus?</h4>
        <p>
          Are you sure you want to delete <strong>{{ focusToDelete?.title }}</strong>?
          This will also remove the uploaded image.
        </p>
        <div class="modal-actions">
          <button class="outline-button" @click="cancelDelete">Cancel</button>
          <button class="primary-button" @click="confirmDelete">Yes, delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  max-width: 68.75rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  gap: 1rem;
  flex-wrap: wrap;
}

.no-margin { margin: 0; }

.focus-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 900px) {
  .focus-list { grid-template-columns: repeat(2, 1fr); }
}

.focus-card-admin {
  display: flex;
  gap: 1rem;
  border-radius: 10px;
  padding: 0.75rem;
  background: var(--card-bg, #fff);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  align-items: stretch;
  overflow: hidden;
}

@media (max-width: 700px) {
  .focus-card-admin { flex-direction: column; }
}

.cover-area {
  width: 10rem;
  min-width: 10rem;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 700px) {
  .cover-area { width: 100%; min-width: 0; }
}

.cover-thumb {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: block;
}

.no-cover {
  width: 100%;
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  background: var(--bg-color);
  border-radius: 6px;
  border: 1px dashed var(--border-color);
  font-size: 0.95rem;
}

.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.title {
  font-size: 1.05rem;
  word-break: break-word;
}

.status-badge {
  padding: 0.125rem 0.625rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}
.status-badge.active { background: rgba(30, 174, 219, 0.12); color: var(--primary-color); }
.status-badge.paused { background: rgba(245, 158, 11, 0.12); color: #d97706; }
.status-badge.completed { background: rgba(46, 204, 113, 0.12); color: #16a34a; }

.desc {
  margin: 0;
  font-size: 0.9rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.progress-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.progress-bar-wrapper {
  flex: 1;
  height: 0.5rem;
  background: #f1f1f1;
  border-radius: 4px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: var(--primary-color);
  border-radius: 4px;
  transition: width 0.4s ease;
  min-width: 0.25rem;
}

.progress-label { font-size: 0.85rem; white-space: nowrap; }

.card-actions {
  margin-top: auto;
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.primary-button, .outline-button {
  min-height: 2.25rem;
  padding: 0.45rem 0.7rem;
  line-height: 1;
}

.create-btn { white-space: nowrap; }
.page-btn { min-width: 2.25rem; text-align: center; }
.active-page { background-color: var(--primary-color); color: #fff; border-color: var(--primary-color); }

.pagination-wrap { margin-top: 1.25rem; }

.pagination {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: nowrap;
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

.pagination-info { margin-left: 1rem; font-size: 0.95rem; }

.modal-backdrop {
  padding: 1rem;
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  z-index: 3000;
}

.modal {
  box-sizing: border-box;
  width: 100%;
  max-width: 32.5rem;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
  justify-content: flex-end;
}

.muted { color: var(--text-light); }
img { max-width: 100%; height: auto; display: block; }
</style>
