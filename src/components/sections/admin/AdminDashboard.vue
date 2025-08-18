<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();

const BUCKET = "project-images"; // keep in sync

// UI state
const isLoading = ref(false);
const projects = ref([]);
const searchQuery = ref("");
const errorMessage = ref(null);
const deletingProjectId = ref(null);
const showDeleteConfirm = ref(false);
const projectPendingDelete = ref(null);

// Pagination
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

// --- helpers for storage deletion ---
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

async function removeObjectByPublicUrl(publicUrl) {
  const path = extractStoragePath(publicUrl);
  if (!path) return false;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.warn("storage remove error", error);
    return false;
  }
  return true;
}

// --- sanitize search input for PostgREST or() grammar ---
function sanitizeSearchTerm(raw) {
  if (!raw) return "";
  // remove characters that break the PostgREST parser in or()
  // commas separate expressions, quotes/parentheses and backslashes cause parsing issues,
  // percent signs we don't allow from raw input (we add them ourselves).
  const cleaned = raw
    .replace(/[,()%"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned;
}

// --- load projects (server-side pagination + optional search) ---
async function loadProjects() {
  isLoading.value = true;
  errorMessage.value = null;

  try {
    const from = (currentPage.value - 1) * itemsPerPage.value;
    const to = from + itemsPerPage.value - 1;
    const fields = "id,slug,title,cover_image,images,tags,created_at";

    const raw = (searchQuery.value || "").trim();

    // Base query (no filter)
    let query = supabase
      .from("projects")
      .select(fields, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (raw) {
      const safe = sanitizeSearchTerm(raw);

      if (safe.length > 0) {
        // Escape chars that break the PostgREST logic-tree parser
        const escapeLogic = (s) => s.replaceAll(/[(),]/g, "\\$&");

        // Build the like term for ilike.*term*
        const likeTerm = escapeLogic(safe);

        // Build a single-element array literal for tags.cs.{elem}
        // Quote if needed (commas/spaces/braces/quotes). Also escape \" and \\.
        const arrayElem = (s) => {
          const esc = s.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
          const needsQuotes = /[,\s{}"]/.test(esc);
          return needsQuotes ? `"${esc}"` : esc;
        };
        const tagsElem = arrayElem(safe);

        // One OR expression covering title, slug, and tags contains
        const orExpr = [
          `title.ilike.*${likeTerm}*`,
          `slug.ilike.*${likeTerm}*`,
          `tags.cs.{${tagsElem}}`, // exact element match in text[] tags
        ].join(",");

        query = supabase
          .from("projects")
          .select(fields, { count: "exact" })
          .or(orExpr)
          .order("created_at", { ascending: false })
          .range(from, to);
      }
    }

    const { data = [], error = null, count = 0 } = (await query) ?? {};
    if (error) throw error;

    projects.value = Array.isArray(data) ? data : [];
    totalItems.value =
      typeof count === "number" ? count : Array.isArray(data) ? data.length : 0;

    // If current page is out of range (e.g. after deletions), clamp and refetch once
    if (currentPage.value > totalPages.value && totalPages.value > 0) {
      currentPage.value = totalPages.value;
      await loadProjects();
    }
  } catch (err) {
    console.error("loadProjects error", err);
    errorMessage.value = err?.message ?? "Failed to load projects";
    toast.error("Failed to load projects: " + errorMessage.value);
  } finally {
    isLoading.value = false;
  }
}

// initial load
onMounted(loadProjects);

// watch page / pageSize to reload
watch([currentPage, itemsPerPage], () => loadProjects());

// --- delete flow ---
function promptDelete(project) {
  projectPendingDelete.value = project;
  showDeleteConfirm.value = true;
}

function cancelDelete() {
  projectPendingDelete.value = null;
  showDeleteConfirm.value = false;
}

async function confirmDelete() {
  if (!projectPendingDelete.value) return;
  const p = projectPendingDelete.value;
  showDeleteConfirm.value = false;
  deletingProjectId.value = p.id;

  try {
    // delete files (best-effort)
    if (p.cover_image) {
      const ok = await removeObjectByPublicUrl(p.cover_image);
      if (!ok) {
        toast.warning(
          "Some files couldn't be removed from storage (see console).",
        );
        console.warn("Failed to delete cover:", p.cover_image);
      }
    }
    if (Array.isArray(p.images) && p.images.length) {
      for (const u of p.images) {
        if (!u) continue;
        const ok = await removeObjectByPublicUrl(u);
        if (!ok) console.warn("Failed to remove image:", u);
      }
    }

    // delete DB row
    const { error } = await supabase.from("projects").delete().eq("id", p.id);
    if (error) throw error;

    // update local state & counters
    projects.value = projects.value.filter((x) => x.id !== p.id);
    totalItems.value = Math.max(0, totalItems.value - 1);

    // if current page empty and >1, go back a page and reload
    if (projects.value.length === 0 && currentPage.value > 1) {
      currentPage.value = Math.max(1, currentPage.value - 1);
      await loadProjects();
    }

    toast.success(`Project "${p.title || p.slug}" deleted`);
  } catch (err) {
    console.error("confirmDelete error", err);
    toast.error("Failed to delete project: " + (err?.message ?? ""));
  } finally {
    deletingProjectId.value = null;
    projectPendingDelete.value = null;
  }
}

// navigation
function goCreate() {
  router.push("/admin/create-project");
}
function goEdit(id) {
  router.push(`/admin/projects/${id}/edit`);
}

// explicit search action run by Enter or Search button
async function runSearch() {
  currentPage.value = 1;
  await loadProjects();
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
            <!-- no auto-search on input -->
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
        <div v-for="p in projects" :key="p.id" class="project-card-admin">
          <div class="cover-area">
            <img
              v-if="p.cover_image"
              :src="p.cover_image"
              class="cover-thumb"
            />
            <div v-else class="no-cover">No cover</div>
          </div>

          <div class="card-body">
            <div class="meta">
              <strong class="title">{{ p.title || "(untitled)" }}</strong>
              <small class="muted mono">{{ p.slug }}</small>
            </div>

            <div class="tags">
              <span v-for="(t, i) in p.tags || []" :key="i" class="tag">{{
                t
              }}</span>
            </div>

            <div class="card-actions">
              <button class="outline-button" @click="goEdit(p.id)">Edit</button>
              <button
                class="outline-button"
                :disabled="deletingProjectId === p.id"
                @click="promptDelete(p)"
              >
                <span v-if="deletingProjectId === p.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- pagination -->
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
            v-for="n in visiblePageNumbers"
            :key="n"
            :class="[
              'outline-button page-btn',
              { 'active-page': n === currentPage },
            ]"
            @click="currentPage = n"
          >
            {{ n }}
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

    <!-- delete confirmation modal -->
    <div
      v-if="showDeleteConfirm"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal">
        <h4>Delete project?</h4>
        <p>
          Are you sure you want to delete
          <strong>{{
            projectPendingDelete?.title || projectPendingDelete?.slug
          }}</strong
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
/* keep the same styling as before */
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
