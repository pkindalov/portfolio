<script setup>
import { onMounted } from "vue";
import FocusItem from "@/features/current-focus/components/FocusItem.vue";
import { useCurrentFocusStore } from "@/features/current-focus/stores/currentFocus.js";

const STATUS_LABELS = { active: "Active", paused: "Paused", completed: "Completed" };
const store = useCurrentFocusStore();

onMounted(() => {
  store.fetchFocuses();
});
</script>

<template>
  <section id="current-focus" class="current-focus">
    <div class="container">
      <h2 class="section-title">What I'm Working On</h2>

      <div v-if="store.isLoading" class="muted">Loading…</div>
      <div v-else-if="store.loadingError" class="muted">Could not load focuses.</div>
      <div v-else-if="!store.focuses.length" class="muted">Nothing here yet.</div>
      <div v-else class="focus-grid">
        <FocusItem
          v-for="focus in store.focuses"
          :key="focus.id"
          :header="focus.title"
          :status="STATUS_LABELS[focus.status] ?? focus.status"
          :description="focus.description"
          :progressNumPercent="focus.progress"
          :imageUrl="focus.image_url"
          :milestonesCompleted="focus.milestones_completed || []"
          :milestonesActive="focus.milestones_active || []"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
*,
*::before,
*::after {
  box-sizing: border-box;
}

.current-focus {
  padding-top: 7rem;
  padding-bottom: clamp(2.5rem, 6vw, 6.25rem);
  background-color: var(--card-bg);
}

.muted {
  color: var(--text-light);
  margin-top: 2rem;
}

.focus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17.5rem, 1fr));
  gap: clamp(1rem, 3vw, 2.5rem);
  margin-top: clamp(1.5rem, 4vw, 3.125rem);
}

@media (max-width: 420px) {
  .section-title {
    font-size: 2rem;
    margin: 2.5rem 0;
  }

  .focus-grid {
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }
}
</style>
