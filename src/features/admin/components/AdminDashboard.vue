<script setup>
import { ref, onMounted, onUnmounted, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase";
import { useAuthStore } from "@/features/admin/stores/auth";

const router = useRouter();
const route = useRoute();
const toast = useToast();
const auth = useAuthStore();

const projectsCount = ref(null);
const loadingCount = ref(false);
const lastError = ref(null);
const focusCount = ref(null);
const loadingFocusCount = ref(false);
const cvCount = ref(null);
const loadingCvCount = ref(false);
const cvFilesCount = ref(null);
const loadingCvFilesCount = ref(false);

const fetchProjectsCount = async function () {
  lastError.value = null;
  // guard so UI doesn't get stuck on "Loading…" when auth is transiently missing
  if (!auth.user) {
    projectsCount.value = null;
    loadingCount.value = false;
    return;
  }
  loadingCount.value = true;
  try {
    const { count, error } = await supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("isDraft", false)
      .limit(0);
    if (error) throw error;
    projectsCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("[dashboard] Failed to fetch projects count:", err);
    lastError.value = err?.message || String(err);
    toast.warning("Could not load projects count (see console).");
    projectsCount.value = null;
  } finally {
    loadingCount.value = false;
  }
};

const fetchFocusCount = async function () {
  if (!auth.user) { focusCount.value = null; return; }
  loadingFocusCount.value = true;
  try {
    const { count, error } = await supabase
      .from("current_focuses")
      .select("id", { count: "exact", head: true })
      .limit(0);
    if (error) throw error;
    focusCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("[dashboard] Failed to fetch focus count:", err);
    toast.warning("Could not load focus count (see console).");
    focusCount.value = null;
  } finally {
    loadingFocusCount.value = false;
  }
};

const fetchCvCount = async function () {
  if (!auth.user) { cvCount.value = null; return; }
  loadingCvCount.value = true;
  try {
    const { count, error } = await supabase
      .from("cv_entries")
      .select("id", { count: "exact", head: true })
      .limit(0);
    if (error) throw error;
    cvCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("[dashboard] Failed to fetch CV count:", err);
    toast.warning("Could not load CV count (see console).");
    cvCount.value = null;
  } finally {
    loadingCvCount.value = false;
  }
};

const fetchCvFilesCount = async function () {
  if (!auth.user) { cvFilesCount.value = null; return; }
  loadingCvFilesCount.value = true;
  try {
    const { count, error } = await supabase
      .from("cv_files")
      .select("id", { count: "exact", head: true })
      .limit(0);
    if (error) throw error;
    cvFilesCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("[dashboard] Failed to fetch CV files count:", err);
    toast.warning("Could not load CV files count (see console).");
    cvFilesCount.value = null;
  } finally {
    loadingCvFilesCount.value = false;
  }
};

const VISIBILITY_DEBOUNCE_MS = 300;
let visibilityDebounceTimer = null;
const handleVisibility = function () {
  if (document.visibilityState !== "visible") return;
  clearTimeout(visibilityDebounceTimer);
  visibilityDebounceTimer = setTimeout(() => {
    fetchProjectsCount();
    fetchFocusCount();
    fetchCvCount();
    fetchCvFilesCount();
  }, VISIBILITY_DEBOUNCE_MS);
};

let unregisterAfterEach;
const setupRouteRefresh = function () {
  unregisterAfterEach = router.afterEach((to) => {
    if (to.path === "/admin/dashboard" || to.path === "/admin/projects" || to.path === "/admin/cv") {
      fetchProjectsCount();
      fetchFocusCount();
      fetchCvCount();
    }
    if (to.path === "/admin/dashboard" || to.path === "/admin/cv-files") {
      fetchCvFilesCount();
    }
  });
};

onMounted(async () => {
  if (!auth.initialized) await auth.init();
  await Promise.all([fetchProjectsCount(), fetchFocusCount(), fetchCvCount(), fetchCvFilesCount()]);
  setupRouteRefresh();
  document.addEventListener("visibilitychange", handleVisibility);
});

onUnmounted(() => {
  unregisterAfterEach?.();
  clearTimeout(visibilityDebounceTimer);
  document.removeEventListener("visibilitychange", handleVisibility);
});

watch(
    () => [auth.initialized, auth.user?.id, auth.isAdmin],
    ([initialized], [wasInitialized]) => {
      if (!initialized) return;
      // Skip the false→true initialization transition — onMounted already fetched after auth.init()
      if (!wasInitialized) return;
      fetchProjectsCount();
      fetchFocusCount();
      fetchCvCount();
      fetchCvFilesCount();
    }
);
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card dashboard-overview">
      <h3 class="section-title">Admin Dashboard</h3>
      <p class="muted subheading">Quick access to admin areas.</p>

      <div class="cards-grid">
        <div class="area-card" role="button" @click="$router.push('/admin/projects')">
          <div class="area-card-body">
            <div class="area-icon">📁</div>
            <div class="area-main">
              <div class="area-row">
                <h4 class="area-title">Projects</h4>
                <div class="projects-meta">
                  <div class="projects-count" aria-live="polite">
                    <small v-if="loadingCount" class="muted">Loading…</small>
                    <small v-else-if="projectsCount === null" class="muted">—</small>
                    <small v-else class="muted">{{ projectsCount }} project{{ projectsCount === 1 ? "" : "s" }}</small>
                  </div>
                  <button class="icon-button" @click.stop="fetchProjectsCount" :disabled="loadingCount" aria-label="Refresh projects count">🔄</button>
                </div>
              </div>
              <p class="area-desc muted">Create, edit, and remove portfolio projects.</p>
            </div>
          </div>
          <div class="area-footer">
            <div class="footer-left muted">Manage projects →</div>
            <button class="quick-create" @click.stop="$router.push('/admin/create-project')">+ Create</button>
          </div>
        </div>

        <div class="area-card" role="button" @click="$router.push('/admin/current-focus')">
          <div class="area-card-body">
            <div class="area-icon">🎯</div>
            <div class="area-main">
              <div class="area-row">
                <h4 class="area-title">Current Focus</h4>
                <div class="projects-meta">
                  <div class="projects-count" aria-live="polite">
                    <small v-if="loadingFocusCount" class="muted">Loading…</small>
                    <small v-else-if="focusCount === null" class="muted">—</small>
                    <small v-else class="muted">{{ focusCount }} item{{ focusCount === 1 ? "" : "s" }}</small>
                  </div>
                  <button class="icon-button" @click.stop="fetchFocusCount" :disabled="loadingFocusCount" aria-label="Refresh focus count">🔄</button>
                </div>
              </div>
              <p class="area-desc muted">Manage what you're currently working on.</p>
            </div>
          </div>
          <div class="area-footer">
            <div class="footer-left muted">Manage focus →</div>
            <button class="quick-create" @click.stop="$router.push('/admin/current-focus/create')">+ Add</button>
          </div>
        </div>

        <div class="area-card" role="button" @click="$router.push('/admin/cv')">
          <div class="area-card-body">
            <div class="area-icon">📄</div>
            <div class="area-main">
              <div class="area-row">
                <h4 class="area-title">CV</h4>
                <div class="projects-meta">
                  <div class="projects-count" aria-live="polite">
                    <small v-if="loadingCvCount" class="muted">Loading…</small>
                    <small v-else-if="cvCount === null" class="muted">—</small>
                    <small v-else class="muted">{{ cvCount }} entr{{ cvCount === 1 ? "y" : "ies" }}</small>
                  </div>
                  <button class="icon-button" @click.stop="fetchCvCount" :disabled="loadingCvCount" aria-label="Refresh CV count">🔄</button>
                </div>
              </div>
              <p class="area-desc muted">Manage experience, education, certifications, and skills.</p>
            </div>
          </div>
          <div class="area-footer">
            <div class="footer-left muted">Manage CV →</div>
            <button class="quick-create" @click.stop="$router.push('/admin/cv/create')">+ Add entry</button>
          </div>
        </div>

        <div class="area-card" role="button" @click="$router.push('/admin/cv-files')">
          <div class="area-card-body">
            <div class="area-icon">🗂️</div>
            <div class="area-main">
              <div class="area-row">
                <h4 class="area-title">CV Files</h4>
                <div class="projects-meta">
                  <div class="projects-count" aria-live="polite">
                    <small v-if="loadingCvFilesCount" class="muted">Loading…</small>
                    <small v-else-if="cvFilesCount === null" class="muted">—</small>
                    <small v-else class="muted">{{ cvFilesCount }} version{{ cvFilesCount === 1 ? "" : "s" }}</small>
                  </div>
                  <button class="icon-button" @click.stop="fetchCvFilesCount" :disabled="loadingCvFilesCount" aria-label="Refresh CV files count">🔄</button>
                </div>
              </div>
              <p class="area-desc muted">Upload CV versions and pick the one visitors download.</p>
            </div>
          </div>
          <div class="area-footer">
            <div class="footer-left muted">Manage CV files →</div>
            <button class="quick-create" @click.stop="$router.push('/admin/cv-files')">+ Upload</button>
          </div>
        </div>
      </div>

      <div v-if="lastError" class="error-banner">Error: {{ lastError }}</div>
    </div>
  </div>
</template>



<style scoped>
.admin-wrap {
  max-width: 68.75rem;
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
.subheading {
  margin-top: 0.5rem;
  margin-bottom: 1.25rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  margin-top: 1rem;
}
@media (min-width: 700px) {
  .cards-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* area card (clickable) */
.area-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: left;
  padding: 1rem;
  border-radius: 10px;
  background: white;
  border: 1px solid var(--border-color);
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition:
    transform 0.2s ease-in-out,
    box-shadow 0.2s ease-in-out;
  width: 100%;
  text-decoration: none;
  color: inherit;
}
.area-card:focus {
  outline: none;
}
.area-card:focus-visible {
  box-shadow: 0 6px 18px rgba(2, 132, 199, 0.15);
  transform: translateY(-2px);
  border-color: var(--primary-color);
}
.area-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}
.area-card.disabled {
  opacity: 0.65;
  cursor: not-allowed;
  pointer-events: none;
}

.area-card-body {
  display: flex;
  gap: 1rem;
  align-items: center;
}
.area-icon {
  font-size: 2rem;
  width: 3rem;
  text-align: center;
}
.area-main {
  flex: 1;
}
.area-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  justify-content: space-between;
}
.area-title {
  margin: 0 0 0.25rem 0;
  font-size: 1.05rem;
}
.area-desc {
  margin: 0;
}

/* projects meta (count + refresh) */
.projects-meta {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.projects-count {
  font-size: 0.95rem;
}

/* refresh icon button */
.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.875rem;
  height: 1.875rem;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  padding: 0.125rem;
}
.icon-button:focus-visible {
  outline: 2px solid rgba(14, 165, 233, 0.18);
  outline-offset: 2px;
}
.icon-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* footer: quick create and link */
.area-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 0.75rem;
  gap: 0.5rem;
}
.footer-left {
  font-size: 0.95rem;
}

/* quick create CTA */
.quick-create {
  background: var(--primary-color);
  color: white;
  border: none;
  padding: 0.35rem 0.6rem;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: transform 0.2s ease-in-out;
}
.quick-create:active {
  transform: translateY(1px);
}
.quick-create:focus {
  outline: 2px solid rgba(14, 165, 233, 0.18);
  outline-offset: 2px;
}

/* small helpers */
.muted {
  color: var(--text-light);
}

.error-banner {
  margin-top: 1rem;
  color: tomato;
}

/* responsive */
@media (max-width: 560px) {
  .area-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
  .area-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
}
</style>
