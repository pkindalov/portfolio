<script setup>
import {ref} from "vue";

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
  }
});

const results = ref([]);
const emit = defineEmits(["search", "clear"]);
const searchQuery = ref("");

const handleSearch = async function () {
  if (!searchQuery.value.trim()) {
    emit("clear");
    return;
  }

  results.value = await props.search(props.currentPage, props.itemsPerPage, searchQuery.value, false);
  emit('search', results.value);
}

</script>

<template>
  <div class="search-area">
    <input
        v-model="searchQuery"
        @keydown.enter.prevent="() => handleSearch()"
        placeholder="Search title, slug, tags..."
        class="search-input"
    />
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
</style>