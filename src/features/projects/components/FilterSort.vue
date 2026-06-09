<script setup>
import {ref, watch} from "vue";

const props = defineProps({
  availableTags: {type: Array, default: () => []},
  availableYears: {type: Array, default: () => []},
  initialFilters: {type: Object, default: () => ({tag: "all", year: "all", sortKey: "created_desc"})},
  disabled: {type: Boolean, default: false},
});

const emit = defineEmits(["change", "clear"]);

const selectedTag = ref(props.initialFilters.tag ?? "all");
const selectedYear = ref(props.initialFilters.year ?? "all");
const selectedSort = ref(props.initialFilters.sortKey ?? "created_desc");

watch(
    () => props.initialFilters,
    (newVal) => {
      selectedTag.value = newVal?.tag ?? "all";
      selectedYear.value = newVal?.year ?? "all";
      selectedSort.value = newVal?.sortKey ?? "created_desc";
    },
    {deep: true}
);

const emitChange = function () {
  emit("change", {
    tag: selectedTag.value,
    year: selectedYear.value,
    sortKey: selectedSort.value,
  });
}

const clearFilters = function () {
  selectedTag.value = "all";
  selectedYear.value = "all";
  selectedSort.value = "created_desc";
  emit("clear");
  emitChange();
}
</script>

<template>
  <div class="filter-sort-controls" :aria-disabled="disabled">
    <label class="control">
      <span class="label-text">Tag</span>
      <select :disabled="disabled" v-model="selectedTag" @change="emitChange">
        <option value="all">All</option>
        <option v-for="tagItem in availableTags" :key="tagItem" :value="tagItem">{{ tagItem }}</option>
      </select>
    </label>

    <label class="control">
      <span class="label-text">Year</span>
      <select :disabled="disabled" v-model="selectedYear" @change="emitChange">
        <option value="all">All</option>
        <option v-for="yearItem in availableYears" :key="yearItem" :value="String(yearItem)">{{ yearItem }}</option>
      </select>
    </label>

    <label class="control">
      <span class="label-text">Sort</span>
      <select :disabled="disabled" v-model="selectedSort" @change="emitChange">
        <option value="created_desc">Newest</option>
        <option value="created_asc">Oldest</option>
        <option value="title_asc">Title A → Z</option>
        <option value="title_desc">Title Z → A</option>
      </select>
    </label>

    <button class="outline-button clear-button" @click="clearFilters" :disabled="disabled">Clear</button>
  </div>
</template>

<style scoped>
.filter-sort-controls {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 4rem;
  flex-wrap: wrap;
}

/* group label + select */
.control {
  display: flex;
  flex-direction: column;
  font-size: 0.85rem;
}

.label-text {
  margin-bottom: 0.25rem;
  font-size: 0.8rem;
  color: var(--text-light);
}

.filter-sort-controls select {
  padding: 0.35rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  min-width: 8.75rem;
}
.filter-sort-controls select:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

/* Clear button aligned with selects */
.clear-button {
  align-self: flex-end; /* aligns it with the selects */
  margin-left: 0.25rem;
  background: transparent;
  padding: 0.45rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  cursor: pointer;
}
</style>
