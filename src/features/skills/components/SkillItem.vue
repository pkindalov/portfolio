<script setup>
defineProps({
  name: { type: String, default: "" },
  percent: { type: Number, default: 0 },
});
</script>

<template>
  <div class="skill-item">
    <div class="skill-info">
      <span class="skill-name">{{ name }}</span>
      <span class="skill-percent">{{ percent }}%</span>
    </div>
    <div class="skill-bar">
      <!-- inline width required: JS-driven dynamic value can't use a static CSS class -->
      <div class="skill-progress" :style="{ width: percent + '%' }"></div>
    </div>
  </div>
</template>

<style scoped>
.skill-item {
  margin-bottom: 1.5rem;
}

.skill-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.skill-name {
  font-weight: 500;
}

.skill-percent {
  color: var(--primary-color);
  font-weight: 600;
}

.skill-bar {
  height: 0.5rem;
  background-color: var(--border-color);
  border-radius: 4px;
}

.skill-progress {
  height: 100%;
  background-color: var(--primary-color);
  border-radius: 4px;
  width: 0;
  transition: width 1s ease;
}
</style>
