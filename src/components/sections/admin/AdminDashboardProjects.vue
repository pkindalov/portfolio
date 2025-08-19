<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();

const BUCKET = "project-images"; // keep in sync

/* UI + state */
const isLoading = ref(false);
const projects = ref([]);
const searchQuery = ref("");
const errorMessage = ref(null);

const deletingProjectId = ref(null);
const showDeleteModal = ref(false);
const projectToDelete = ref(null);

/* pagination */
const currentPage = ref(1);
const itemsPerPage = ref(10);
const totalItems = ref(0);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalItems.value / itemsPerPage.value)),
);

const visiblePageNumbers = computed(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  const maxButtons = 7;
  if (total <= maxButtons)
    return Array.from({ length: total }, (_, i) => i + 1);

  let start = Math.max(1, current - 3);
  let end = Math.min(total, current + 3);

  if (start === 1) end = start + maxButtons - 1;
  if (end === total) start = Math.max(1, end - maxButtons + 1);

  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

/* ---------- helpers: storage ---------- */
function extractStoragePath(publicUrl) {
  try {
    if (!publicUrl) return null;
    const u = new URL(publicUrl);
    const parts = u.pathname.split("/").filter(Boolean);

    const pubIdx = parts.indexOf("public");
    if (pubIdx !== -1 && parts[pubIdx + 1] === BUCKET) {
      return decodeURIComponent(parts.slice(pubIdx + 2).join("/"));
    }
    const bucketIdx = parts.indexOf(BUCKET);
    if (bucketIdx !== -1) {
      return decodeURIComponent(parts.slice(bucketIdx + 1).join("/"));
    }
    const objIdx = parts.indexOf("object");
    if (
      objIdx !== -1 &&
      parts[objIdx + 1] === "public" &&
      parts[objIdx + 2] === BUCKET
    ) {
      return decodeURIComponent(parts.slice(objIdx + 3).join("/"));
    }
    return null;
  } catch (e) {
    console.warn("extractStoragePath error", e);
    return null;
  }
}

async function removeStorageObject(publicUrl) {
  const path = extractStoragePath(publicUrl);
  if (!path) {
    console.warn("Could not detect storage path for URL:", publicUrl);
    return false;
  }
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.warn("storage remove error", error);
    return false;
  }
  return true;
}

/* ---------- sanitize + tag element builder ---------- */
/*
 sanitizeTerm removes characters that break PostgREST or() grammar:
  - commas, parentheses, quotes, percent, backslashes are removed/replaced
  - multiple spaces collapsed
*/
function sanitizeTerm(raw) {
  if (!raw) return "";
  return raw
    .replace(/[,()%"'\\]/g, " ") // remove potentially problematic chars
    .replace(/\s+/g, " ")
    .trim();
}

/*
 buildTagsElement escapes double-quotes/backslashes and wraps in double-quotes
 only when necessary (space, comma, brace, quote present). Returns a string
 that can be injected inside tags.cs.{<elem>}
*/
function buildTagsElement(token) {
  if (!token) return "";
  // escape backslashes and double quotes for the element literal
  const escaped = token.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const needsQuotes = /[,\s{}"]/.test(escaped);
  return needsQuotes ? `"${escaped}"` : escaped;
}

/* ---------- fetch projects (server-side pagination + search) ---------- */
async function fetchProjects(pageToFetch = currentPage.value) {
  isLoading.value = true;
  errorMessage.value = null;

  try {
    const from = (pageToFetch - 1) * itemsPerPage.value;
    const to = from + itemsPerPage.value - 1;
    const fields = "id,slug,title,cover_image,images,tags,created_at";

    const raw = (searchQuery.value || "").trim();
    let query;

    if (raw) {
      const safe = sanitizeTerm(raw);
      if (safe.length > 0) {
        // like pattern used for ilike
        const likeTerm = `%${safe}%`;

        // build tags element for tags.cs.{...} (exact single element match)
        const tagsElem = buildTagsElement(safe);

        // OR expression: title ilike, slug ilike, or tags contains the element
        // Use curly braces for tags.cs.{elem}
        const orExpr = `title.ilike.${likeTerm},slug.ilike.${likeTerm},tags.cs.{${tagsElem}}`;

        query = supabase
          .from("projects")
          .select(fields, { count: "exact" })
          .or(orExpr)
          .order("created_at", { ascending: false })
          .range(from, to);
      } else {
        // sanitized to empty => fallback to no filter
        query = supabase
          .from("projects")
          .select(fields, { count: "exact" })
          .order("created_at", { ascending: false })
          .range(from, to);
      }
    } else {
      // no search
      query = supabase
        .from("projects")
        .select(fields, { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);
    }

    const { data = [], error = null, count = 0 } = (await query) ?? {};
    if (error) throw error;

    projects.value = Array.isArray(data) ? data : [];
    totalItems.value =
      typeof count === "number" ? count : Array.isArray(data) ? data.length : 0;

    // clamp page if out-of-range (non-recursive)
    const lastPage = Math.max(
      1,
      Math.ceil(totalItems.value / itemsPerPage.value),
    );
    if (pageToFetch > lastPage && lastPage > 0) {
      currentPage.value = lastPage;
      // fetch the corrected page once
      const from2 = (lastPage - 1) * itemsPerPage.value;
      const to2 = from2 + itemsPerPage.value - 1;
      let finalQuery;
      if (raw && sanitizeTerm(raw).length > 0) {
        const safe2 = sanitizeTerm(raw);
        const likeTerm2 = `%${safe2}%`;
        const tagsElem2 = buildTagsElement(safe2);
        const orExpr2 = `title.ilike.${likeTerm2},slug.ilike.${likeTerm2},tags.cs.{${tagsElem2}}`;
        finalQuery = supabase
          .from("projects")
          .select(fields, { count: "exact" })
          .or(orExpr2)
          .order("created_at", { ascending: false })
          .range(from2, to2);
      } else {
        finalQuery = supabase
          .from("projects")
          .select(fields, { count: "exact" })
          .order("created_at", { ascending: false })
          .range(from2, to2);
      }
      const {
        data: data2 = [],
        error: e2 = null,
        count: count2 = 0,
      } = (await finalQuery) ?? {};
      if (e2) throw e2;
      projects.value = Array.isArray(data2) ? data2 : [];
      totalItems.value =
        typeof count2 === "number"
          ? count2
          : Array.isArray(data2)
            ? data2.length
            : 0;
    }
  } catch (err) {
    console.error("fetchProjects error", err);
    errorMessage.value = err?.message ?? "Failed to load projects";
    toast.error("Failed to load projects: " + errorMessage.value);
  } finally {
    isLoading.value = false;
  }
}

/* initial load */
onMounted(() => fetchProjects(currentPage.value));

/* watch page/itemsPerPage -> reload */
watch([currentPage, itemsPerPage], () => fetchProjects(currentPage.value));

/* ---------- delete flow ---------- */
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
  const project = projectToDelete.value;
  showDeleteModal.value = false;
  deletingProjectId.value = project.id;

  try {
    if (project.cover_image) {
      const ok = await removeStorageObject(project.cover_image);
      if (!ok) {
        toast.warning(
          "Failed to delete some files from storage (see console).",
        );
        console.warn("Failed to remove cover:", project.cover_image);
      }
    }
    if (Array.isArray(project.images) && project.images.length) {
      for (const url of project.images) {
        if (!url) continue;
        const ok = await removeStorageObject(url);
        if (!ok) console.warn("Failed to remove image:", url);
      }
    }

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", project.id);
    if (error) throw error;

    projects.value = projects.value.filter((p) => p.id !== project.id);
    totalItems.value = Math.max(0, totalItems.value - 1);

    if (projects.value.length === 0 && currentPage.value > 1) {
      currentPage.value = Math.max(1, currentPage.value - 1);
      await fetchProjects(currentPage.value);
    }

    toast.success(`Project "${project.title || project.slug}" deleted`);
  } catch (err) {
    console.error("confirmDelete error", err);
    toast.error("Failed to delete project: " + (err?.message ?? ""));
  } finally {
    deletingProjectId.value = null;
    projectToDelete.value = null;
  }
}

/* navigation & search */
function goCreate() {
  router.push("/admin/create-project");
}
function goEdit(id) {
  router.push(`/admin/projects/${id}/edit`);
}

async function runSearch() {
  currentPage.value = 1;
  await fetchProjects(1);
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
            <input
              v-model="searchQuery"
              @keydown.enter.prevent="runSearch"
              placeholder="Search title, slug, tags..."
              class="search-input"
            />
            <button class="outline-button" @click="runSearch">Search</button>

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

      <div v-if="isLoading" class="muted">Loading…</div>
      <div v-else-if="!projects.length" class="muted">No projects found.</div>

      <div v-else class="dashboard-grid">
        <div
          v-for="project in projects"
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
                >{{ tag }}</span
              >
            </div>

            <div class="card-actions">
              <button class="outline-button" @click="goEdit(project.id)">
                Edit
              </button>
              <button
                class="outline-button"
                :disabled="deletingProjectId === project.id"
                @click="promptDeleteProject(project)"
              >
                <span v-if="deletingProjectId === project.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="totalItems > itemsPerPage" class="pagination-wrap">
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
            {{ totalItems }} projects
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
/* styling retained from your last version */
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
  align-items: center;
}
.search-input {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  min-width: 220px;
  background: transparent;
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
  font-family: var(--code-font);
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
</style>
