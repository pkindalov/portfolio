<script setup>
import ProjectCard from "@/components/sections/projects/ProjectCard.vue";
import projectData from "@/data/projectData";
import {computed, ref, watch, onMounted} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useProjectsStore} from "@/stores/projects.js";
import Search from "@/components/ui/Search.vue";
import Pagination from "@/components/ui/Pagination.vue";
import FilterSort from "@/components/sections/projects/FilterSort.vue";

const route = useRoute();
const router = useRouter();
const store = useProjectsStore();

const sbProjects = computed(() =>
    Array.isArray(store.featuredProjects) && store.featuredProjects.length
        ? store.featuredProjects
        : projectData.slice(0, 3)
);

const rawPage = route.query.page;
const initialPage = Array.isArray(rawPage) ? +rawPage[0] : +rawPage;
const currentPage = ref(isNaN(initialPage) ? 1 : initialPage);
const itemsPerPage = ref(10);
const projectsPerPage = ref(3);

const rawSearch = route.query.search;
const initialKeyword = Array.isArray(rawSearch) ? rawSearch[0] : rawSearch || "";
const keyword = ref(initialKeyword);

const isSearching = ref(false);
const displayedProjects = ref([...projectData, ...sbProjects.value]);

watch(sbProjects, (newVal) => {
  if (!isSearching.value) displayedProjects.value = [...projectData, ...newVal];
});

watch(
    () => route.query.page,
    (newPage) => {
      const pageRaw = Array.isArray(newPage) ? newPage[0] : newPage;
      const parsed = parseInt(pageRaw);
      currentPage.value = isNaN(parsed) ? 1 : parsed;
    }
);


const sbLoading = ref(false);
const sbError = ref(null);

const extractUniqueTags = function (projects) {
  const tagSet = new Set();
  for (const project of projects || []) {
    const tagsField = project.tags;
    if (Array.isArray(tagsField)) {
      for (const tagItem of tagsField) if (tagItem) tagSet.add(String(tagItem));
    } else if (typeof tagsField === "string" && tagsField.length) {
      const trimmed = tagsField.replace(/^\{|\}$/g, "");
      trimmed.split(",").map(x => x.trim()).filter(Boolean).forEach(x => tagSet.add(x));
    }
  }
  return Array.from(tagSet).sort((a, b) => a.localeCompare(b, undefined, {sensitivity: "base"}));
}

const extractUniqueYears = function (projects) {
  const yearSet = new Set();
  for (const project of projects || []) {
    if (!project.created_at) continue;
    const dt = new Date(project.created_at);
    if (!Number.isNaN(dt.getTime())) yearSet.add(dt.getFullYear());
  }
  return Array.from(yearSet).sort((a, b) => b - a);
}

const combinedProjects = computed(() => [...projectData, ...sbProjects.value]);
const availableTags = computed(() => extractUniqueTags(combinedProjects.value));
const availableYears = computed(() => extractUniqueYears(combinedProjects.value));

const initialFilterTag = route.query.tag ? (Array.isArray(route.query.tag) ? route.query.tag[0] : route.query.tag) : "all";
const initialFilterYear = route.query.year ? (Array.isArray(route.query.year) ? route.query.year[0] : route.query.year) : "all";
const initialFilterSortKey = route.query.sort ? (Array.isArray(route.query.sort) ? route.query.sort[0] : route.query.sort) : "created_desc";

const filters = ref({
  tag: initialFilterTag,
  year: initialFilterYear,
  sortKey: initialFilterSortKey
});


const sourceProjects = computed(() => (isSearching.value ? displayedProjects.value : combinedProjects.value));

const filteredProjects = computed(() => {
  let workingList = Array.isArray(sourceProjects.value) ? sourceProjects.value.slice() : [];

  // Tag filter
  if (filters.value.tag && filters.value.tag !== "all") {
    const wantedTagLower = String(filters.value.tag).toLowerCase();
    workingList = workingList.filter((project) => {
      const tagsField = Array.isArray(project.tags)
          ? project.tags
          : (typeof project.tags === "string" ? project.tags.replace(/^\{|\}$/g, "").split(",") : []);
      return tagsField.some(tagItem => String(tagItem).toLowerCase() === wantedTagLower);
    });
  }

  // Year filter
  if (filters.value.year && filters.value.year !== "all") {
    const wantedYearNumber = Number(filters.value.year);
    workingList = workingList.filter((project) => {
      if (!project.created_at) return false;
      const dateObj = new Date(project.created_at);
      return !Number.isNaN(dateObj.getTime()) && dateObj.getFullYear() === wantedYearNumber;
    });
  }

  // Sorting
  const currentSortKey = filters.value.sortKey || "created_desc";
  switch (currentSortKey) {
    case "created_asc":
      workingList.sort((a, b) => (new Date(a.created_at || 0)) - (new Date(b.created_at || 0)));
      break;
    case "created_desc":
      workingList.sort((a, b) => (new Date(b.created_at || 0)) - (new Date(a.created_at || 0)));
      break;
    case "title_asc":
      workingList.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), undefined, {sensitivity: "base"}));
      break;
    case "title_desc":
      workingList.sort((a, b) => String(b.title || "").localeCompare(String(a.title || ""), undefined, {sensitivity: "base"}));
      break;
    default:
      break;
  }

  return workingList;
});

// --- pagination from filteredProjects ---
const totalPages = computed(() => Math.max(1, Math.ceil(filteredProjects.value.length / projectsPerPage.value)));

const paginatedProjects = computed(() => {
  const startIndex = (currentPage.value - 1) * projectsPerPage.value;
  return filteredProjects.value.slice(startIndex, startIndex + projectsPerPage.value);
});

// --- update URL with filters and reset page ---
const applyFiltersToUrlAndResetPage = function (newFilters) {
  const newQuery = {...route.query};
  newQuery.page = 1;
  if (newFilters.tag && newFilters.tag !== "all") newQuery.tag = newFilters.tag; else delete newQuery.tag;
  if (newFilters.year && newFilters.year !== "all") newQuery.year = newFilters.year; else delete newQuery.year;
  if (newFilters.sortKey && newFilters.sortKey !== "created_desc") newQuery.sort = newFilters.sortKey; else delete newQuery.sort;
  router.replace({query: newQuery});
  currentPage.value = 1;
}

const onFilterChange = function (payload) {
  filters.value = {...filters.value, ...payload};
  applyFiltersToUrlAndResetPage(filters.value);
}

const onFilterClear = function () {
  filters.value = {tag: "all", year: "all", sortKey: "created_desc"};
  applyFiltersToUrlAndResetPage(filters.value);
}

// --- SEARCH integration ---
const doSearch = (...args) => store.fetchProjects(...args);
const onSearch = function (payload) {
  const data = Array.isArray(payload) ? payload : (payload?.data ?? []);
  const kw = payload?.keyword ?? (typeof payload === "string" ? payload : keyword.value);

  isSearching.value = true;
  currentPage.value = 1;
  keyword.value = kw;

  router.replace({query: {...route.query, search: kw, page: currentPage.value}});
  displayedProjects.value = Array.isArray(data) ? data : [];
};

const clearSearch = async function () {
  isSearching.value = false;
  currentPage.value = 1;

  const newQuery = {...route.query};
  delete newQuery.search;
  newQuery.page = currentPage.value;
  await router.replace({query: newQuery});

  await store.fetchProjectsByCount();
  displayedProjects.value = [...projectData, ...sbProjects.value];
  keyword.value = "";
};

// --- initial load ---
onMounted(async () => {
  if (keyword.value) {
    isSearching.value = true;
    currentPage.value = 1;
    const data = await doSearch(1, itemsPerPage.value, keyword.value, false);
    displayedProjects.value = Array.isArray(data) ? data : [];
  } else {
    await store.fetchProjectsByCount();
    displayedProjects.value = [...projectData, ...sbProjects.value];
  }
});
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <Search
          :keyword="keyword"
          :currentPage="currentPage"
          :totalPages="totalPages"
          :itemsPerPage="itemsPerPage"
          :search="doSearch"
          :buttonSearch="true"
          @search="onSearch"
          @clear="clearSearch"
      />

      <!-- filter/sort -->
      <FilterSort
          :availableTags="availableTags"
          :availableYears="availableYears"
          :initialFilters="filters.value"
          @change="onFilterChange"
          @clear="onFilterClear"
      />

      <div v-if="sbLoading" class="muted">Loading projects from server…</div>
      <div v-else-if="sbError" class="muted" style="color: #c0392b">
        Failed to load remote projects: {{ sbError }}
      </div>

      <div class="projects-grid">
        <ProjectCard
            v-for="project in paginatedProjects"
            :key="project.id + '-' + (project.slug ?? '')"
            :img="project.img"
            :alt="project.alt"
            :title="project.title"
            :tags="project.tags"
            :description="project.description"
            :id="project.id"
        />
      </div>

      <div class="pagination-controls">
        <Pagination
            :page="currentPage"
            :totalPages="totalPages"
            @change="(newPageNumber) => { currentPage = newPageNumber; router.replace({ query: { ...route.query, page: newPageNumber } }); }"
        />
        <span>Page {{ currentPage }} of {{ totalPages }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.projects {
  background-color: var(--bg-color);
}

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
