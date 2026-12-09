<script setup>
import { ref, computed } from "vue";
import DOMPurify from "dompurify";
import { stripPreCodeTagsKeepContent } from "@/shared/utils/common.js";
import BaseLightbox from "@/shared/components/ui/BaseLightbox.vue";

const props = defineProps({
  header: {
    type: String,
    default: "",
  },
  status: {
    type: String,
    default: "In Progress",
  },
  description: {
    type: String,
    default: "",
  },
  progressNumPercent: {
    type: Number,
    default: 0,
  },
  imageUrl: {
    type: [String, null],
    default: null,
  },
  milestonesCompleted: {
    type: Array,
    default: () => [],
  },
  milestonesActive: {
    type: Array,
    default: () => [],
  },
});

const lightboxOpen = ref(false);

const safeDescription = computed(() =>
  DOMPurify.sanitize(stripPreCodeTagsKeepContent(props.description))
);
</script>

<template>
  <div class="focus-item">
    <button
      v-if="props.imageUrl"
      type="button"
      class="image-btn"
      @click="lightboxOpen = true"
      :aria-label="`View full image for ${props.header}`"
    >
      <img :src="props.imageUrl" :alt="props.header" class="focus-image" />
    </button>

    <div class="focus-header">
      <h3>{{ props.header }}</h3>
      <span class="focus-status">{{ props.status }}</span>
    </div>
    <div
      class="focus-description"
      v-html="safeDescription"
    ></div>
    <div class="progress-container">
      <div class="progress-info">
        <span>Overall Progress</span>
        <span class="progress-percent">{{ props.progressNumPercent }}%</span>
      </div>
      <div class="progress-bar-wrapper">
        <!-- inline width required: JS-driven dynamic value can't use a static CSS class -->
      <div
          class="progress-bar-fill"
          :style="{ width: props.progressNumPercent + '%' }"
        ></div>
      </div>
    </div>

    <ul v-if="props.milestonesCompleted.length || props.milestonesActive.length" class="milestones">
      <li v-for="m in props.milestonesCompleted" :key="m" class="milestone completed">✓ {{ m }}</li>
      <li v-for="m in props.milestonesActive" :key="m" class="milestone active">→ {{ m }}</li>
    </ul>
  </div>

  <BaseLightbox
    v-if="props.imageUrl"
    :images="[{ src: props.imageUrl, alt: props.header }]"
    v-model="lightboxOpen"
    :startIndex="0"
  />
</template>

<style scoped>
.focus-item {
  background-color: var(--card-bg);
  border-radius: var(--radius);
  padding: clamp(1rem, 2.5vw, 2.1875rem);
  box-shadow: var(--card-shadow);
  transition: var(--transition);
  overflow: hidden;
}

.image-btn {
  display: block;
  padding: 0;
  border: none;
  background: none;
  cursor: zoom-in;
  margin-top: calc(-1 * clamp(1rem, 2.5vw, 2.1875rem));
  margin-left: calc(-1 * clamp(1rem, 2.5vw, 2.1875rem));
  margin-right: calc(-1 * clamp(1rem, 2.5vw, 2.1875rem));
  margin-bottom: 1rem;
  width: calc(100% + 2 * clamp(1rem, 2.5vw, 2.1875rem));
  overflow: hidden;
}

.image-btn:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.focus-image {
  width: 100%;
  aspect-ratio: 16 / 9;
  /* object-fit: cover; */
  object-fit: scale-down;
  display: block;
  transition: transform 0.3s ease;
}

.image-btn:hover .focus-image {
  transform: scale(1.03);
}

.focus-header {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.focus-status {
  padding: 0.375rem 0.875rem;
  border-radius: 1.25rem;
  font-size: 0.72rem;
  font-weight: 600;
  background-color: rgba(30, 174, 219, 0.1);
  color: var(--primary-color);
  white-space: nowrap;
  align-self: flex-start;
}

.focus-description {
  color: var(--light-text);
  margin: 0.875rem 0 1.25rem;
  line-height: 1.6;
  font-size: clamp(0.9rem, 1.6vw, 1rem);
}

.focus-description :deep(p) {
  margin: 0 0 0.5em;
}
.focus-description :deep(p:last-child) {
  margin-bottom: 0;
}
.focus-description :deep(ul),
.focus-description :deep(ol) {
  padding-left: 1.4em;
  margin: 0.4em 0;
}
.focus-description :deep(strong) {
  font-weight: 600;
}
.focus-description :deep(em) {
  font-style: italic;
}
.focus-description :deep(a) {
  color: var(--primary-color);
  text-decoration: underline;
}

.progress-container {
  margin-bottom: 1.125rem;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.625rem;
  font-size: 0.9rem;
}

.progress-info span:first-child {
  color: var(--text-color);
  font-weight: 500;
}

.progress-percent {
  color: var(--primary-color);
  font-weight: 700;
  font-size: clamp(0.95rem, 1.6vw, 1.1rem);
  margin-left: 0.75rem;
  white-space: nowrap;
}

.progress-bar-wrapper {
  height: 0.75rem;
  background-color: var(--border-color);
  border-radius: 6px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(
    90deg,
    var(--primary-color),
    var(--primary-color)
  );
  border-radius: 6px;
  transition: width 1s ease-in-out;
  min-width: 4px;
}

@media (max-width: 420px) {
  .focus-status {
    align-self: flex-start;
  }
}

.milestones {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.milestone {
  font-size: 0.88rem;
  line-height: 1.4;
}

.milestone.completed {
  color: var(--text-color);
  opacity: 0.7;
}

.milestone.active {
  color: var(--primary-color);
  font-weight: 500;
}
</style>
