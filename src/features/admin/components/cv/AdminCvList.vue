<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useCvEntriesStore } from "@/features/cv/stores/cvEntries.js";

const ITEMS_PER_PAGE = 20;
const MAX_PAGINATION_BUTTONS = 7;

const TYPE_LABELS = { experience: "Experience", education: "Education", certification: "Certification" };

const router = useRouter();
const store = useCvEntriesStore();

const showDeleteModal = ref(false);
const entryToDelete = ref(null);
const currentPage = ref(1);

const totalPages = computed(() => Math.max(1, Math.ceil(store.totalItems / ITEMS_PER_PAGE)));

const visiblePageNumbers = computed(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  if (total <= MAX_PAGINATION_BUTTONS) return [...Array(total).keys()].map((i) => i + 1);
  let start = Math.max(1, current - 3);
  let end = Math.min(total, current + 3);
  if (start === 1) end = Math.min(total, MAX_PAGINATION_BUTTONS);
  if (end === total) start = Math.max(1, total - MAX_PAGINATION_BUTTONS + 1);
  return [...Array(end - start + 1).keys()].map((i) => start + i);
});

onMounted(() => store.fetchEntriesAdmin(currentPage.value, ITEMS_PER_PAGE));

watch(currentPage, () => store.fetchEntriesAdmin(currentPage.value, ITEMS_PER_PAGE));

const promptDelete = function (entry) {
  entryToDelete.value = entry;
  showDeleteModal.value = true;
};

const cancelDelete = function () {
  entryToDelete.value = null;
  showDeleteModal.value = false;
};

const confirmDelete = async function () {
  if (!entryToDelete.value) return;
  const res = await store.deleteEntry(entryToDelete.value);
  if (res.ok) {
    showDeleteModal.value = false;
    entryToDelete.value = null;
    const lastPage = Math.max(1, Math.ceil(store.totalItems / ITEMS_PER_PAGE));
    if (currentPage.value > lastPage) {
      currentPage.value = lastPage;
    } else {
      await store.fetchEntriesAdmin(currentPage.value, ITEMS_PER_PAGE);
    }
  }
};
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <h3 class="section-title no-margin">CV Entries</h3>
        <div class="header-actions">
          <button class="outline-button" @click="router.push('/admin/cv/skills')">Manage Skills</button>
          <button class="primary-button" @click="router.push('/admin/cv/create')">+ Add Entry</button>
        </div>
      </div>

      <div v-if="store.isLoading" class="muted">Loading…</div>
      <div v-else-if="store.loadingError" class="muted error">{{ store.loadingError }}</div>
      <div v-else-if="!store.entries.length" class="muted empty">No CV entries yet. Add your first entry.</div>

      <div v-else class="entry-list">
        <div
          v-for="entry in store.entries"
          :key="entry.id"
          class="entry-card"
        >
          <div class="entry-left">
            <span
              class="type-badge"
              :class="`badge--${entry.type}`"
            >{{ TYPE_LABELS[entry.type] ?? entry.type }}</span>
            <div class="entry-info">
              <strong class="entry-title">{{ entry.title }}</strong>
              <span class="entry-org">{{ entry.organization }}</span>
              <span class="entry-period muted">{{ entry.period }}{{ entry.location ? ` · ${entry.location}` : '' }}</span>
            </div>
          </div>

          <div class="entry-right">
            <span class="sort-order muted">order: {{ entry.sort_order }}</span>
            <div class="entry-actions">
              <button class="outline-button sm" @click="router.push(`/admin/cv/${entry.id}/edit`)">Edit</button>
              <button
                class="outline-button sm danger"
                :disabled="store.deletingId === entry.id"
                @click="promptDelete(entry)"
              >
                <span v-if="store.deletingId === entry.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="store.totalItems > ITEMS_PER_PAGE" class="pagination-wrap">
        <div class="pagination">
          <button class="outline-button" :disabled="currentPage === 1" @click="currentPage = Math.max(1, currentPage - 1)">Prev</button>
          <button
            v-for="pageNumber in visiblePageNumbers"
            :key="pageNumber"
            :class="['outline-button page-btn', { 'active-page': pageNumber === currentPage }]"
            @click="currentPage = pageNumber"
          >{{ pageNumber }}</button>
          <button class="outline-button" :disabled="currentPage >= totalPages" @click="currentPage = Math.min(totalPages, currentPage + 1)">Next</button>
          <span class="muted pagination-info">{{ store.totalItems }} entries</span>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <h4 id="delete-modal-title">Delete entry?</h4>
        <p>Delete <strong>{{ entryToDelete?.title }}</strong> at {{ entryToDelete?.organization }}?
          <template v-if="entryToDelete?.certificate_url"> This will also remove the uploaded certificate.</template>
        </p>
        <div class="modal-actions">
          <button class="outline-button" :disabled="store.deletingId !== null" @click="cancelDelete">Cancel</button>
          <button class="primary-button" :disabled="store.deletingId !== null" @click="confirmDelete">Yes, delete</button>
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

.header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.no-margin { margin: 0; }
.empty { margin-top: 1rem; }

.entry-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.entry-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.875rem 1rem;
  background: var(--card-bg, #fff);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  flex-wrap: wrap;
}

.entry-left {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  flex: 1;
  min-width: 0;
}

.type-badge {
  padding: 0.2rem 0.55rem;
  border-radius: 9999px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
  margin-top: 0.1rem;
}

.entry-info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.entry-title {
  font-size: 0.95rem;
  word-break: break-word;
}

.entry-org {
  font-size: 0.85rem;
  color: var(--text-light);
}

.entry-period {
  font-size: 0.8rem;
}

.entry-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.sort-order {
  font-size: 0.8rem;
  white-space: nowrap;
}

.entry-actions {
  display: flex;
  gap: 0.4rem;
}

.outline-button.sm {
  padding: 0.3rem 0.6rem;
  font-size: 0.82rem;
  min-height: 1.875rem;
}

.badge--experience { background-color: rgba(14, 165, 233, 0.09); color: #0ea5e9; }
.badge--education { background-color: rgba(139, 92, 246, 0.09); color: #8b5cf6; }
.badge--certification { background-color: rgba(245, 158, 11, 0.09); color: #f59e0b; }

.outline-button.danger {
  border-color: #f87171;
  color: #dc2626;
}

.outline-button.danger:hover:not(:disabled) {
  background-color: rgba(239, 68, 68, 0.06);
}

.primary-button, .outline-button {
  min-height: 2.25rem;
  padding: 0.45rem 0.7rem;
  line-height: 1;
}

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

.pagination-info { margin-left: 1rem; font-size: 0.9rem; }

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
.error { color: tomato; }
</style>
