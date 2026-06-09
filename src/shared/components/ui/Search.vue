<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  search: {
    type: Function,
    required: true,
  },
  keyword: {
    type: String,
    required: false,
    default: "",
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
const searchQuery = ref(props.keyword || "");
const loading = ref(false); // prevent duplicate concurrent searches

// Keep internal input in sync with prop changes (so URL updates reflect in the input)
watch(
    () => props.keyword,
    (v) => {
      searchQuery.value = v || "";
    }
);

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
    emit("search", { data: results.value, keyword: term });
  } catch (err) {
    console.warn("Search failed", err);
    results.value = [];
    emit("search", { data: results.value, keyword: term });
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
  min-width: 13.75rem;
  background: transparent;
}
.search-input:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.outline-button {
  background: transparent;
  padding: 0.45rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: var(--transition, all 0.2s ease-in-out);
}
.outline-button:hover {
  background: var(--hover-bg, rgba(0, 0, 0, 0.05));
}
.outline-button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
</style>