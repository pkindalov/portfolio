<script setup>
import {ref, computed, onMounted, watch} from "vue";
import {useRouter} from "vue-router";
import {useToast} from "vue-toastification";
import {useProjectsStore} from "@/stores/projects";
import Switch from "@/components/ui/Switch.vue";
import Search from "@/components/ui/Search.vue";

const router = useRouter();
const toast = useToast();
const projectsStore = useProjectsStore();

/* local UI state */
const searchQuery = ref("");
const showDeleteModal = ref(false);
const projectToDelete = ref(null);
const isDraft = ref(false);
const isSearching = ref(false);

/* pagination local */
const currentPage = ref(1);
const itemsPerPage = ref(10);

const totalPages = computed(() =>
    Math.max(1, Math.ceil(projectsStore.totalItems / itemsPerPage.value))
);

const visiblePageNumbers = computed(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  const maxButtons = 7;
  if (total <= maxButtons) return Array.from({length: total}, (_, i) => i + 1);

  let start = Math.max(1, current - 3);
  let end = Math.min(total, current + 3);

  if (start === 1) end = start + maxButtons - 1;
  if (end === total) start = Math.max(1, end - maxButtons + 1);

  return Array.from({length: end - start + 1}, (_, i) => start + i);
});

const initialFetch = async function() {
  if (isSearching.value) return;
  await projectsStore.fetchProjects(currentPage.value, itemsPerPage.value, searchQuery.value, isDraft.value);
}

onMounted(() => {
  projectsStore.fetchProjects(currentPage.value, itemsPerPage.value, searchQuery.value, isDraft.value);
});

watch([currentPage, itemsPerPage, isDraft], () => {
  projectsStore.fetchProjects(currentPage.value, itemsPerPage.value, searchQuery.value, isDraft.value);
});


function goCreate() {
  router.push("/admin/create-project");
}

function goEdit(id) {
  router.push(`/admin/projects/${id}/edit`);
}

function promptDeleteProject(project) {
  projectToDelete.value = project;
  showDeleteModal.value = true;
}

function cancelDelete() {
  projectToDelete.value = null;
  showDeleteModal.value = false;
}

async function confirmDelete() {
  if (!projectToDelete.value) return;
  showDeleteModal.value = false;

  const res = await projectsStore.deleteProject(projectToDelete.value, {
    currentPage: currentPage.value,
    itemsPerPage: itemsPerPage.value,
    search: searchQuery.value,
  });

  if (res.ok) {
    const lastPage = Math.max(1, Math.ceil(projectsStore.totalItems / itemsPerPage.value));
    if (currentPage.value > lastPage) {
      currentPage.value = lastPage;
    }
    projectToDelete.value = null;
  } else {
    toast.error("Delete failed: " + (res.message || ""));
    projectToDelete.value = null;
  }
}

const onSearch = async function (payload) {
  // payload is { data, keyword } from Search component
  const results = payload?.data ?? [];
  const keyword = payload?.keyword ?? "";

  isSearching.value = true;
  searchQuery.value = keyword;
  currentPage.value = 1;

  await projectsStore.fetchProjects(1, itemsPerPage.value, searchQuery.value, isDraft.value);
  projectsStore.projects = Array.isArray(results) ? results : [];
  projectsStore.totalItems = Array.isArray(results) ? results.length : 0;
};

const clearSearch = async function() {
  isSearching.value = false;
  searchQuery.value = "";
  currentPage.value = 1;
  await initialFetch();
}

</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <div class="header-left">
          <h3 class="section-title no-margin">Admin Dashboard</h3>
        </div>

        <div class="header-right">
          <div class="search-area">
            <Search
                :currentPage="currentPage"
                :totalPages="totalPages"
                :itemsPerPage="itemsPerPage"
                :search="(...args) => projectsStore.fetchProjects(...args)"
                :buttonSearch="false"
                @search="onSearch"
                @clear="clearSearch"
            />

            <select
                v-model.number="itemsPerPage"
                class="page-size-select"
                title="Items per page"
            >
              <option :value="5">5 / page</option>
              <option :value="10">10 / page</option>
              <option :value="20">20 / page</option>
              <option :value="50">50 / page</option>
            </select>

            <button class="primary-button create-btn" @click="goCreate">
              + Create project
            </button>
          </div>
        </div>
      </div>

      <div class="showDraftOptionCont">
       <Switch v-model="isDraft" label-on-text="Hide Drafts" label-off-text="Show Drafts" />
      </div>

      <div v-if="projectsStore.isLoading" class="muted">Loading…</div>
      <div v-else-if="!projectsStore.projects.length" class="muted">No projects found.</div>
      <div v-else class="dashboard-grid">
        <div
            v-for="project in projectsStore.projects"
            :key="project.id"
            class="project-card-admin"
        >
          <div class="cover-area">
            <img
                v-if="project.cover_image"
                :src="project.cover_image"
                class="cover-thumb"
            />
            <div v-else class="no-cover">No cover</div>
          </div>

          <div class="card-body">
            <div class="meta">
              <strong class="title">{{ project.title || "(untitled)" }}</strong>
              <small class="muted mono">{{ project.slug }}</small>
            </div>

            <div class="tags">
              <span
                  v-for="(tag, index) in project.tags || []"
                  :key="index"
                  class="tag"
              >{{ tag }}</span>
            </div>

            <div class="card-actions">
              <button class="outline-button" @click="goEdit(project.id)">
                Edit
              </button>
              <button
                  class="outline-button"
                  :disabled="projectsStore.deletingProjectId === project.id"
                  @click="promptDeleteProject(project)"
              >
                <span v-if="projectsStore.deletingProjectId === project.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="projectsStore.totalItems > itemsPerPage" class="pagination-wrap">
        <div class="pagination">
          <button
              class="outline-button"
              :disabled="currentPage === 1"
              @click="currentPage = Math.max(1, currentPage - 1)"
          >
            Prev
          </button>

          <button
              v-for="pageNumber in visiblePageNumbers"
              :key="pageNumber"
              :class="[
              'outline-button page-btn',
              { 'active-page': pageNumber === currentPage },
            ]"
              @click="currentPage = pageNumber"
          >
            {{ pageNumber }}
          </button>

          <button
              class="outline-button"
              :disabled="currentPage >= totalPages"
              @click="currentPage = Math.min(totalPages, currentPage + 1)"
          >
            Next
          </button>

          <div class="muted pagination-info">
            Page {{ currentPage }} / {{ totalPages }} —
            {{ projectsStore.totalItems }} projects
          </div>
        </div>
      </div>
    </div>

    <div
        v-if="showDeleteModal"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
    >
      <div class="modal">
        <h4>Delete project?</h4>
        <p>
          Are you sure you want to delete
          <strong>{{ projectToDelete?.title || projectToDelete?.slug }}</strong
          >? This will remove the DB row and attempt to delete uploaded files
          (cover + images).
        </p>
        <div class="modal-actions">
          <button class="outline-button" @click="cancelDelete">Cancel</button>
          <button class="primary-button" @click="confirmDelete">
            Yes, delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
/* Mobile fixes + minimal changes */

/* sensible box-sizing */
*, *::before, *::after { box-sizing: border-box; }

/* wrapper padding tuned for small screens */
.admin-wrap {
  max-width: 1100px;
  margin: 2rem auto;
  padding-top: 3.2rem; /* reduced for phones */
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

/* allow header to wrap cleanly on narrow screens */
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  gap: 1rem;
  flex-wrap: wrap;
}

/* make header stack on small viewports so search controls don't overflow */
@media (max-width: 820px) {
  .admin-header { flex-direction: column; align-items: stretch; gap: 0.5rem; }
  .header-right { justify-content: flex-start; width: 100%; }
  .header-left  { width: 100%; display:flex; justify-content:space-between; align-items:center; }
}

/* search area: allow the search input (first child) to grow and other controls to stay compact */
.search-area {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  min-width: 0;
}

/* first control (the Search component) should take available space */
.search-area > :first-child {
  flex: 1 1 200px;
  min-width: 140px;
  min-height: 38px;
}

/* keep selects and buttons compact and non-shrinking */
.search-area > select,
.search-area > .page-size-select,
.search-area > .create-btn {
  flex: 0 0 auto;
}

/* select sizing */
.page-size-select {
  padding: 0.45rem 0.6rem;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  appearance: none;
  height: 38px;
  line-height: 1;
  min-width: 88px;
}

/* create button */
.create-btn {
  padding: 0.45rem 0.7rem;
  line-height: 1;
  white-space: nowrap;
}

/* grid - single column on narrow screens */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

/* two-column layout on wider screens */
@media (min-width: 900px) {
  .dashboard-grid { grid-template-columns: repeat(2, 1fr); }
}

/* project card - allow stacking and remove forcing min-height on phone */
.project-card-admin {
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

/* stack the card contents on small screens */
@media (max-width: 700px) {
  .project-card-admin { flex-direction: column; }
}

/* cover-area: fixed width on desktop, full width on phones */
.cover-area {
  width: 160px;
  min-width: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

@media (max-width: 900px) {
  .cover-area { width: 140px; min-width: 140px; }
}

@media (max-width: 700px) {
  .cover-area { width: 100%; min-width: 0; }
}

/* cover image: use aspect-ratio so it scales nicely instead of forcing height */
.cover-thumb {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: block;
  max-height: 220px;
}

/* no-cover box matches image sizing */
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

/* card body - prevent overflow and allow wrapping */
.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
  overflow: visible;
}

/* ensure titles wrap rather than overflow */
.title {
  font-size: 1.05rem;
  line-height: 1.2;
  word-break: break-word;
  overflow-wrap: anywhere;
  white-space: normal;
}

/* tags: keep them readable on narrow screens */
.tags { display:flex; gap:0.35rem; flex-wrap:wrap; align-items:center; }

/* action buttons: wrap and stretch on small screens */
.card-actions {
  margin-top: auto;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}

/* make buttons easier to tap on phones and avoid overflow */
.primary-button,
.outline-button {
  min-height: 36px;
  line-height: 1;
  padding: 0.45rem 0.7rem;
}

/* reduce page button size on small screens to fit better */
.page-btn { min-width: 36px; padding: 0.3rem 0.5rem; text-align:center; }

@media (max-width: 420px) {
  .page-btn { min-width: 30px; font-size: 0.9rem; padding: 0.25rem 0.4rem; }
}

/* pagination: allow horizontal scroll if buttons overflow */
.pagination {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: nowrap;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 0.25rem;
}

/* hide native scrollbar visually while preserving functionality (non-invasive) */
.pagination::-webkit-scrollbar { height: 6px; }
.pagination::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.06); border-radius: 6px; }

/* pagination info stacks on tiny screens */
.pagination-info { margin-left: 1rem; font-size: 0.95rem; color:var(--text-light); }
@media (max-width: 520px) {
  .pagination-info { width: 100%; margin-left: 0; margin-top: 0.5rem; }
}

/* modal: keep padding on small devices */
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
  max-width: 520px;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

/* small touch target improvements */
button, select { -webkit-tap-highlight-color: transparent; }

/* images safety */
img { max-width: 100%; height: auto; display: block; }

.meta {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: baseline;
  gap: .5rem;
}
</style>

