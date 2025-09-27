<script setup>
import { computed } from "vue";

const props = defineProps({
  // current page (1-based)
  page: { type: Number, required: true },

  // total pages (>= 1)
  totalPages: { type: Number, required: true },

  // optional disable
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["change"]);

// normalized current page (safe number)
const currentPageValue = computed(() => Math.max(1, Math.floor(props.page || 1)));

// normalized total pages (safe number)
const totalPagesCount = computed(() => Math.max(1, Math.floor(props.totalPages || 1)));

function setPage(newPage) {
  if (props.disabled) return;
  if (!Number.isFinite(newPage)) return;

  const normalized = Math.max(1, Math.min(totalPagesCount.value, Math.floor(newPage)));
  if (normalized === currentPageValue.value) return;
  emit("change", normalized);
}

function goToPrev() {
  setPage(currentPageValue.value - 1);
}
function goToNext() {
  setPage(currentPageValue.value + 1);
}
</script>

<template>
  <div class="pagination">
    <button @click="goToPrev" :disabled="currentPageValue === 1 || props.disabled">Prev</button>

    <button
        v-for="pageNum in totalPagesCount"
        :key="pageNum"
        @click="setPage(pageNum)"
        :class="{ active: pageNum === currentPageValue }"
        :disabled="props.disabled"
    >
      {{ pageNum }}
    </button>

    <button @click="goToNext" :disabled="currentPageValue === totalPagesCount || props.disabled">Next</button>
  </div>
</template>

<style scoped>
.projects-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.5rem;
  margin-bottom: 2rem;
}

@media (min-width: 768px) {
  .projects-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .projects-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
}

.pagination-controls button {
  background-color: var(--bg-color);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 0.5rem 1rem;
  cursor: pointer;
  transition: var(--transition);
}

.pagination-controls button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-controls span {
  font-size: 0.95rem;
  color: var(--text-light);
}
</style>