<script setup>
const props = defineProps({
  header: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    default: 'In Progress',
  },
  description: {
    type: String,
    default: '',
  },
  progressNumPercent: {
    type: Number,
    default: 0,
  },
  imageUrl: {
    type: String,
    default: null,
  },
})
</script>

<template>
  <div class="focus-item">
    <img v-if="props.imageUrl" :src="props.imageUrl" :alt="props.header" class="focus-image" />
    <div class="focus-header">
      <h3>{{ props.header }}</h3>
      <span class="focus-status">{{ props.status }}</span>
    </div>
    <p class="focus-description">{{ props.description }}</p>
    <div class="progress-container">
      <div class="progress-info">
        <span>Overall Progress</span>
        <span class="progress-percent">{{ props.progressNumPercent }}%</span>
      </div>
      <div class="progress-bar-wrapper">
        <div class="progress-bar-fill" :style="{width: props.progressNumPercent + '%'}"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.focus-item {
  background-color: white;
  border-radius: var(--radius);
  padding: clamp(16px, 2.5vw, 35px);
  box-shadow: var(--card-shadow);
  transition: var(--transition);
  overflow: hidden;
}

.focus-image {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px;
  margin-bottom: 1rem;
  display: block;
}

.focus-header {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: flex-start;
  margin-bottom: 15px;
}

.focus-status {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 0.72rem;
  font-weight: 600;
  background-color: rgba(30, 174, 219, 0.1);
  color: var(--primary-color);
  white-space: nowrap;
  align-self: flex-start;
}

.focus-description {
  color: var(--light-text);
  margin: 14px 0 20px;
  line-height: 1.6;
  font-size: clamp(.9rem, 1.6vw, 1rem);
}

.progress-container {
  margin-bottom: 18px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: 0.9rem;
}

.progress-info span:first-child {
  color: var(--text-color);
  font-weight: 500;
}

.progress-percent {
  color: var(--primary-color);
  font-weight: 700;
  font-size: clamp(.95rem, 1.6vw, 1.1rem);
  margin-left: 12px;
  white-space: nowrap;
}

.progress-bar-wrapper {
  height: 12px;
  background-color: #f1f1f1;
  border-radius: 6px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-color));
  border-radius: 6px;
  transition: width 1s ease-in-out;
  min-width: 6%;
}

@media (max-width: 420px) {
  .focus-status {
    align-self: flex-start;
  }
}
</style>
