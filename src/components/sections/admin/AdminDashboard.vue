<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();

const BUCKET = "project-images"; // keep in sync with your bucket name

// UI state
const loading = ref(false);
const projects = ref([]);
const filter = ref("");
const error = ref(null);
const deletingProjectId = ref(null); // id of the project currently being deleted
const showConfirmDelete = ref(false);
const projectToDelete = ref(null); // { id, cover_image, images, title }

// ---------- helpers: storage path extraction & remove ----------
function extractStoragePath(url) {
  try {
    if (!url) return null;
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    // try variants that Supabase uses for public links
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

async function removeStorageObjectByUrl(url) {
  const path = extractStoragePath(url);
  if (!path) {
    console.warn("Could not detect storage path for URL:", url);
    return false;
  }
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.warn("storage remove error", error);
    return false;
  }
  return true;
}

// ---------- fetch projects ----------
async function fetchProjects() {
  loading.value = true;
  error.value = null;
  try {
    // select the fields we need
    const { data, error: e } = await supabase
      .from("projects")
      .select("id,slug,title,cover_image,images,tags,created_at")
      .order("created_at", { ascending: false });
    if (e) throw e;
    projects.value = Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("fetchProjects error", err);
    error.value = err?.message ?? "Failed to load projects";
    toast.error("Failed to load projects: " + error.value);
  } finally {
    loading.value = false;
  }
}

// ---------- filtered list ----------
const filtered = computed(() => {
  if (!filter.value.trim()) return projects.value;
  const q = filter.value.trim().toLowerCase();
  return projects.value.filter((p) => {
    return (
      (p.title || "").toLowerCase().includes(q) ||
      (p.slug || "").toLowerCase().includes(q) ||
      (p.tags || []).join(", ").toLowerCase().includes(q)
    );
  });
});

// ---------- delete flow ----------
function promptDeleteProject(p) {
  projectToDelete.value = p;
  showConfirmDelete.value = true;
}

function cancelDelete() {
  showConfirmDelete.value = false;
  projectToDelete.value = null;
}

async function confirmDelete() {
  if (!projectToDelete.value) return;
  const p = projectToDelete.value;
  showConfirmDelete.value = false;
  deletingProjectId.value = p.id;

  try {
    // 1) attempt to delete cover (if present)
    if (p.cover_image) {
      const ok = await removeStorageObjectByUrl(p.cover_image);
      if (!ok) {
        // log only; we still try to delete DB row (because you may want to skip physical file removal)
        console.warn("Failed to remove cover:", p.cover_image);
        toast.warning(
          "Failed to delete some files from storage (see console).",
        );
      }
    }

    // 2) attempt to delete images array
    if (Array.isArray(p.images) && p.images.length) {
      // run sequentially to avoid bursts (also easier to surface errors)
      for (const u of p.images) {
        if (!u) continue;
        const ok = await removeStorageObjectByUrl(u);
        if (!ok) {
          console.warn("Failed to remove image:", u);
        }
      }
    }

    // 3) delete DB row
    const { error: delErr } = await supabase
      .from("projects")
      .delete()
      .eq("id", p.id);
    if (delErr) throw delErr;

    // 4) remove from local array
    projects.value = projects.value.filter((x) => x.id !== p.id);

    toast.success(`Project "${p.title || p.slug}" deleted`);
  } catch (err) {
    console.error("delete project error", err);
    toast.error("Failed to delete project: " + (err?.message ?? ""));
  } finally {
    deletingProjectId.value = null;
    projectToDelete.value = null;
  }
}

// ---------- navigate to create/edit ----------
function goCreate() {
  router.push("/admin/create-project"); // adjust if your route name/path differs
}
function goEdit(id) {
  router.push(`/admin/projects/${id}/edit`); // adjust if your edit route differs
}

onMounted(fetchProjects);
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header header-flex">
        <div class="title-wrap">
          <h3 class="section-title no-margin">Admin Dashboard</h3>
        </div>

        <div class="search-wrap">
          <input
            v-model="filter"
            placeholder="Search by title, slug, tags..."
            class="search-input"
          />
          <button class="primary-button create-btn" @click="goCreate">
            + Create project
          </button>
        </div>
      </div>

      <div v-if="loading" class="muted">Loading…</div>
      <div v-else-if="!projects.length" class="muted">No projects found.</div>

      <div v-else class="dashboard-grid">
        <div v-for="p in filtered" :key="p.id" class="project-card-admin">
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
              <small class="muted mono slug-inline">{{ p.slug }}</small>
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
                @click="promptDeleteProject(p)"
              >
                <span v-if="deletingProjectId === p.id">Deleting…</span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Confirm delete modal -->
    <div
      v-if="showConfirmDelete"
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
          (cover + images). This action cannot be undone.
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
  max-width: 900px;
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
  margin-bottom: 2rem;
}

/* header layout */
.admin-header {
  margin-bottom: 1rem;
}
.header-flex {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
}
.title-wrap {
  display: flex;
  gap: 1rem;
  align-items: center;
}

/* search area */
.search-wrap {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}
.search-input {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 0.95rem;
  background: transparent;
  transition: var(--transition);
}
.search-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04);
}
.create-btn {
  white-space: nowrap;
}

/* grid & cards */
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
  align-items: stretch;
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
.slug-inline {
  margin-left: 6px;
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

/* small helpers */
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
</style>
