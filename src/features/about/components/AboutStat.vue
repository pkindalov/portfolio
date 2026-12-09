<script setup>
defineProps({
  statNumber: { type: String, default: "" },
  statLabel: { type: String, default: "" },
});
</script>
<template>
  <div class="stat">
    <span class="stat-number">{{ statNumber }}</span>
    <span class="stat-label">{{ statLabel }}</span>
  </div>
</template>
<style scoped>
.stat {
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 2rem;
  font-weight: 700;
  color: var(--primary-color);
  margin-bottom: 0.5rem;
}

.stat-label {
  color: var(--text-light);
  font-size: 0.95rem;
}
</style>
