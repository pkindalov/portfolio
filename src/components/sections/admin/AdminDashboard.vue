<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const router = useRouter();
const toast = useToast();

const BUCKET = "project-images";

// projects count state
const projectsCount = ref(null);
const loadingCount = ref(false);

// navigation
function goToProjects() {
  router.push("/admin/projects");
}
function goCreate() {
  router.push("/admin/create-project");
}

/** Fetch total number of projects (lightweight).
 * Uses supabase head:true to only fetch count where supported.
 */
async function fetchProjectsCount() {
  loadingCount.value = true;
  try {
    // request head to get only count (no rows)
    const { error, count } = await supabase
      .from("projects")
      .select("*", { head: true, count: "exact" });

    if (error) throw error;
    projectsCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("Failed to fetch projects count:", err);
    toast.warning("Could not load projects count (see console).");
    projectsCount.value = null;
  } finally {
    loadingCount.value = false;
  }
}

// initial fetch when component mounts
onMounted(() => {
  fetchProjectsCount();

  // refresh count when navigation returns to the admin dashboard
  // (e.g. after user creates/edits a project and navigates back)
  // router.afterEach returns an unregister function in Vue Router v4,
  // but guard against undefined just in case.
  const unregister = router.afterEach((to /*, from */) => {
    // adjust the path(s) according to your routes
    if (to.path === "/admin" || to.path === "/admin/dashboard") {
      fetchProjectsCount();
    }
    // also refresh if user opens the main projects listing
    if (to.path === "/admin/projects") {
      fetchProjectsCount();
    }
  });

  // cleanup on unmount
  onUnmounted(() => {
    if (typeof unregister === "function") unregister();
  });
});
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card dashboard-overview">
      <h3 class="section-title">Admin Dashboard</h3>
      <p class="muted subheading">
        Quick access to admin areas. Click a card to manage that section.
      </p>

      <div class="cards-grid">
        <!-- Projects card (clickable + keyboard accessible) -->
        <button
          class="area-card"
          @click="goToProjects"
          @keydown.enter.prevent="goToProjects"
          @keydown.space.prevent="goToProjects"
          aria-label="Manage projects"
          title="Open Projects management"
        >
          <div class="area-card-body">
            <div class="area-icon" aria-hidden="true">📁</div>

            <div class="area-main">
              <div class="area-row">
                <h4 class="area-title">Projects</h4>

                <div class="projects-meta">
                  <div class="projects-count" aria-live="polite">
                    <small v-if="loadingCount" class="muted">Loading…</small>
                    <small v-else-if="projectsCount === null" class="muted"
                      >—</small
                    >
                    <small v-else class="muted">
                      {{ projectsCount }} project{{
                        projectsCount === 1 ? "" : "s"
                      }}
                    </small>
                  </div>

                  <!-- refresh icon -->
                  <button
                    class="icon-button"
                    @click.stop="fetchProjectsCount"
                    :disabled="loadingCount"
                    aria-label="Refresh projects count"
                    title="Refresh projects count"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M21 12a9 9 0 10-3.16 6.04"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                      <path
                        d="M21 3v6h-6"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              <p class="area-desc muted">
                Create, edit, and remove portfolio projects.
              </p>
            </div>
          </div>

          <div class="area-footer">
            <div class="footer-left muted">Manage projects →</div>

            <!-- Quick create CTA with tooltip via title attribute -->
            <button
              class="quick-create"
              @click.stop="goCreate"
              title="Quick create a new project"
              aria-label="Quick create project"
            >
              + Create
            </button>
          </div>
        </button>

        <!-- Placeholder future card -->
        <div class="area-card disabled" aria-disabled="true">
          <div class="area-card-body">
            <div class="area-icon">✍️</div>
            <div>
              <h4 class="area-title">Blog (coming soon)</h4>
              <p class="area-desc muted">
                Draft posts, manage categories and comments.
              </p>
            </div>
          </div>
          <div class="area-footer muted">Not implemented</div>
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
    transform 0.12s ease,
    box-shadow 0.12s ease;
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
  width: 48px;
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
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  padding: 2px;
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
  transition: transform 0.08s ease;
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
