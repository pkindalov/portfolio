<script setup>
import { ref } from "vue";

const props = defineProps({
  search: {
    type: Function,
    required: true,
  },
  currentPage: {
    type: Number,
    required: false,
    default: 1,
  },
  totalPages: {
    type: Number,
    required: false,
    default: 10,
  },
  itemsPerPage: {
    type: Number,
    required: false,
    default: 10,
  },
  buttonSearch: {
    type: Boolean,
    default: false,
    required: false,
  }
});

const emit = defineEmits(["search", "clear"]);
const results = ref([]);
const searchQuery = ref("");
const loading = ref(false); // prevent duplicate concurrent searches

// Note: always request page=1 for a new search to keep server/client in sync.
const handleSearch = async function () {
  const term = (searchQuery.value || "").trim();
  if (!term) {
    emit("clear");
    return;
  }

  if (loading.value) return; // already searching -> skip duplicate call
  loading.value = true;
  try {
    // force page=1 for new searches
    results.value = await props.search(1, props.itemsPerPage, term, false);
    emit("search", results.value);
  } catch (err) {
    // optional: emit error or show toast from here
    console.warn("Search failed", err);
    results.value = [];
    emit("search", results.value);
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="search-area">
    <input
        v-model="searchQuery"
        @keydown.enter.prevent="handleSearch"
        placeholder="Search title, slug, tags..."
        class="search-input"
    />
    <button v-if="buttonSearch" class="outline-button" @click="handleSearch" :disabled="loading">
      <span v-if="loading">Searching…</span>
      <span v-else>Search</span>
    </button>
  </div>
</template>

<style scoped>
.search-area {
  display: flex;
  gap: 0.6rem;
  align-items: center;
  margin-bottom: 1.5rem;
}

.search-input {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  min-width: 220px;
  background: transparent;
}

.outline-button {
  background: transparent;
  padding: 0.45rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  cursor: pointer;
}
</style>