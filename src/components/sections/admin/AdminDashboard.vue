<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const router = useRouter();
const toast = useToast();

const projectsCount = ref(null);
const loadingCount = ref(false);

// keep path values in one place
function goToProjects() {
  router.push("/admin/projects");
}
function goCreate() {
  router.push("/admin/create-project");
}

// fetch total projects count (fast — head:true)
async function fetchProjectsCount() {
  loadingCount.value = true;
  try {
    // head:true requests only count (no rows). count will be exact if supported.
    const { error, count } = await supabase
      .from("projects")
      .select("*", { head: true, count: "exact" });
    if (error) throw error;
    projectsCount.value = typeof count === "number" ? count : 0;
  } catch (err) {
    console.error("Failed to fetch projects count", err);
    toast.warning("Could not load projects count (see console).");
    projectsCount.value = null;
  } finally {
    loadingCount.value = false;
  }
}

onMounted(() => {
  fetchProjectsCount();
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
        <!-- Projects card: button for keyboard accessibility -->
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
                <div class="projects-count" aria-live="polite">
                  <small v-if="loadingCount" class="muted">Loading…</small>
                  <small v-else-if="projectsCount === null" class="muted"
                    >—</small
                  >
                  <small v-else class="muted"
                    >{{ projectsCount }} project{{
                      projectsCount === 1 ? "" : "s"
                    }}</small
                  >
                </div>
              </div>
              <p class="area-desc muted">
                Create, edit, and remove portfolio projects.
              </p>
            </div>
          </div>

          <div class="area-footer">
            <div class="footer-left muted">Manage projects →</div>

            <!-- Quick create CTA inside the card -->
            <button
              class="quick-create"
              @click.stop="goCreate"
              @keydown.enter.stop
              title="Quick create project"
              aria-label="Quick create project"
            >
              + Create
            </button>
          </div>
        </button>

        <!-- Placeholder card -->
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
.projects-count {
  font-size: 0.95rem;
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
