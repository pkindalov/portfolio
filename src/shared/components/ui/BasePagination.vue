<script setup>
import {computed} from "vue";

const props = defineProps({
  // current page (1-based)
  page: {type: Number, required: true},

  showPageText: {type: Boolean, default: false},

  // total pages (>= 1)
  totalPages: {type: Number, required: true},

  // optional disable
  disabled: {type: Boolean, default: false},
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
  <div class="pagination-controls">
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
      <span v-if="showPageText">Page {{ currentPageValue }} of {{ totalPages }}</span>
    </div>
  </div>
</template>

<style scoped>

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
}

.pagination {
  width: 100%;
  display: flex;
  gap: 0.3rem;
  flex-direction: row;
  justify-content: center;
  flex-wrap: wrap;
  align-items: center;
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

.pagination-controls button.active {
  background-color: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
}

.pagination-controls button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.pagination-controls span {
  font-size: 0.95rem;
  color: var(--text-light);
}
</style>