<script setup>
import { useRouter } from "vue-router";

const router = useRouter();

function goToProjects() {
  router.push("/admin/projects");
}

// future: add goToBlog(), goToUsers(), etc.
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card dashboard-overview">
      <h3 class="section-title">Admin Dashboard</h3>

      <p class="muted subheading">
        Quick access to admin areas. Click a card to manage that section.
      </p>

      <div class="cards-grid">
        <button
          class="area-card"
          @click="goToProjects"
          aria-label="Manage projects"
        >
          <div class="area-card-body">
            <div class="area-icon">📁</div>
            <div>
              <h4 class="area-title">Projects</h4>
              <p class="area-desc muted">
                Create, edit, and remove portfolio projects.
              </p>
            </div>
          </div>
          <div class="area-footer muted">Manage projects →</div>
        </button>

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

        <!-- add more cards as you like -->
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
.dashboard-overview {
  display: block;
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

.area-title {
  margin: 0 0 0.25rem 0;
  font-size: 1.05rem;
}
.area-desc {
  margin: 0;
}

.area-footer {
  margin-top: 0.75rem;
  text-align: right;
  font-size: 0.95rem;
}
.muted {
  color: var(--text-light);
}
</style>
