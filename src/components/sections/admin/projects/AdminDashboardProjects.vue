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

const onSearch = function (results) {
  isSearching.value = true;
  currentPage.value = 1;
  projectsStore.projects = results;
}

const clearSearch = async function() {
  isSearching.value = false;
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
.admin-wrap {
  max-width: 1100px;
  margin: 2rem auto;
  padding-top: 5.2rem;
  padding-left: 1rem;
  padding-right: 1rem;
}

.admin-card {
  background: var(--card-bg);
  padding: 1.25rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.search-area {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
}

.page-size-select {
  padding: 0.45rem 0.6rem;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
}

.create-btn {
  padding: 0.5rem 0.8rem;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 900px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.project-card-admin {
  display: flex;
  gap: 1rem;
  border-radius: 10px;
  padding: 0.75rem;
  background: white;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.cover-area {
  width: 160px;
  min-width: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-thumb {
  width: 100%;
  height: 100px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.no-cover {
  width: 100%;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  background: var(--bg-color);
  border-radius: 6px;
  border: 1px dashed var(--border-color);
}

.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.title {
  font-size: 1.05rem;
}

.mono {
  color: var(--text-light);
}

.tags {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.tag {
  background: rgba(14, 165, 233, 0.08);
  color: var(--primary-color);
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.85rem;
}

.card-actions {
  margin-top: auto;
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.primary-button {
  background: var(--primary-color);
  color: white;
  padding: 0.5rem 0.8rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
}

.outline-button {
  background: transparent;
  padding: 0.45rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  cursor: pointer;
}

.muted {
  color: var(--text-light);
}

/* modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  z-index: 3000;
}

.modal {
  width: 100%;
  max-width: 520px;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1rem;
}

/* pagination */
.pagination-wrap {
  margin-top: 1rem;
}

.pagination {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.page-btn {
  min-width: 38px;
}

.active-page {
  background: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
}

.pagination-info {
  margin-left: 1rem;
  font-size: 0.95rem;
}

.showDraftOptionCont {
  margin-bottom: .4rem;
}
</style>
