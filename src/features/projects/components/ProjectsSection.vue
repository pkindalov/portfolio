<script setup>
import ProjectCard from "@/features/projects/components/ProjectCard.vue";
import projectData from "@/features/projects/data/projectData";
import { computed, ref, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProjectsStore } from "@/features/projects/stores/projects.js";
import BaseSearch from "@/shared/components/ui/BaseSearch.vue";
import BasePagination from "@/shared/components/ui/BasePagination.vue";
import FilterSort from "@/features/projects/components/FilterSort.vue";

const currentRoute = useRoute();
const router = useRouter();
const projectsStore = useProjectsStore();
const sbLoading = ref(false);
const sbError = ref(null);

async function loadFeaturedProjects() {
  sbLoading.value = true;
  sbError.value = null;
  try {
    await projectsStore.fetchProjectsByCount();
  } catch (err) {
    sbError.value = err?.message ?? String(err ?? "Unknown error");
  } finally {
    sbLoading.value = false;
  }
}

const featuredProjectsComputed = computed(() =>
    Array.isArray(projectsStore.featuredProjects) && projectsStore.featuredProjects.length
        ? projectsStore.featuredProjects
        : projectData.slice(0, 3)
);

const rawPage = currentRoute.query.page;
const parsedInitialPage = Array.isArray(rawPage) ? +rawPage[0] : +rawPage;
const currentPage = ref(Number.isNaN(parsedInitialPage) ? 1 : parsedInitialPage);

const itemsPerPage = ref(10);      // used for search requests (server)
const projectsPerPage = ref(3);    // items shown per page in UI

const rawSearch = currentRoute.query.search;
const initialSearchKeyword = Array.isArray(rawSearch) ? rawSearch[0] : (rawSearch || "");
const searchKeyword = ref(initialSearchKeyword);

const isSearching = ref(false);
const displayedProjects = ref([...projectData, ...featuredProjectsComputed.value]);

/* react to featured projects changes (only when not in search) */
watch(featuredProjectsComputed, (newVal) => {
  if (!isSearching.value) {
    displayedProjects.value = [...projectData, ...newVal];
  }
});

/* --- Keep currentPage in sync with the route query page param --- */
watch(
    () => currentRoute.query.page,
    (newPage) => {
      const pageRaw = Array.isArray(newPage) ? newPage[0] : newPage;
      const parsed = parseInt(pageRaw);
      currentPage.value = Number.isNaN(parsed) ? 1 : parsed;
    }
);


const extractUniqueTags = function (projects) {
  const tagSet = new Set();
  for (const project of projects || []) {
    const tagsField = project.tags;
    if (Array.isArray(tagsField)) {
      for (const tagItem of tagsField) if (tagItem) tagSet.add(String(tagItem));
    } else if (typeof tagsField === "string" && tagsField.length) {
      const trimmed = tagsField.replace(/^\{|\}$/g, "");
      trimmed
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
          .forEach((x) => tagSet.add(x));
    }
  }
  return Array.from(tagSet).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
};

const extractUniqueYears = function (projects) {
  const yearSet = new Set();
  for (const project of projects || []) {
    if (!project.year) continue;
    if (!Number.isNaN(project.year)) yearSet.add(project.year);
  }
  return Array.from(yearSet).sort((a, b) => b - a);
};

/* --- Combined / source projects --- */
const combinedProjects = computed(() => [...projectData, ...featuredProjectsComputed.value]);
const sourceProjects = computed(() => (isSearching.value ? displayedProjects.value : combinedProjects.value));

const availableTags = computed(() => extractUniqueTags(sourceProjects.value));
const availableYears = computed(() => extractUniqueYears(sourceProjects.value));

/* --- Initialize filters from route.query (defaults) --- */
const initialFilterTag = currentRoute.query.tag
    ? (Array.isArray(currentRoute.query.tag) ? currentRoute.query.tag[0] : currentRoute.query.tag)
    : "all";
const initialFilterYear = currentRoute.query.year
    ? (Array.isArray(currentRoute.query.year) ? currentRoute.query.year[0] : currentRoute.query.year)
    : "all";
const initialFilterSortKey = currentRoute.query.sort
    ? (Array.isArray(currentRoute.query.sort) ? currentRoute.query.sort[0] : currentRoute.query.sort)
    : "created_desc";

const filters = ref({
  tag: initialFilterTag,
  year: initialFilterYear,
  sortKey: initialFilterSortKey
});

/* --- Filtered list computed from filters + sourceProjects --- */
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


  if (filters.value.year && filters.value.year !== "all") {
    const wantedYearNumber = Number(filters.value.year);
    workingList = workingList.filter((project) => {
      if (!project.year) return false;
      return project.year === wantedYearNumber;
    });
  }

  // Sorting
  const currentSortKey = filters.value.sortKey || "created_desc";
  switch (currentSortKey) {
    case "created_asc":
      workingList.sort((a, b) => (a.year || 0) - (b.year || 0));
      break;
    case "created_desc":
      workingList.sort((a, b) => (b.year || 0) - (a.year || 0));
      break;
    case "title_asc":
      workingList.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), undefined, { sensitivity: "base" }));
      break;
    case "title_desc":
      workingList.sort((a, b) => String(b.title || "").localeCompare(String(a.title || ""), undefined, { sensitivity: "base" }));
      break;
    default:
      break;
  }

  return workingList;
});


const totalPages = computed(() => Math.max(1, Math.ceil(filteredProjects.value.length / projectsPerPage.value)));

const paginatedProjects = computed(() => {
  const startIndex = (currentPage.value - 1) * projectsPerPage.value;
  return filteredProjects.value.slice(startIndex, startIndex + projectsPerPage.value);
});

const applyFiltersToUrlAndResetPage = function (newFilters) {
  const newQuery = { ...currentRoute.query };
  newQuery.page = 1;
  if (newFilters.tag && newFilters.tag !== "all") newQuery.tag = newFilters.tag; else delete newQuery.tag;
  if (newFilters.year && newFilters.year !== "all") newQuery.year = newFilters.year; else delete newQuery.year;
  if (newFilters.sortKey && newFilters.sortKey !== "created_desc") newQuery.sort = newFilters.sortKey; else delete newQuery.sort;
  router.replace({ query: newQuery });
  currentPage.value = 1;
};

const onFilterChange = function (payload) {
  filters.value = { ...filters.value, ...payload };
  applyFiltersToUrlAndResetPage(filters.value);
};

const onFilterClear = function () {
  filters.value = { tag: "all", year: "all", sortKey: "created_desc" };
  applyFiltersToUrlAndResetPage(filters.value);
};

const fetchProjectsOnServer = (...args) => projectsStore.fetchProjects(...args);

const onSearch = async function (payload) {
  const data = Array.isArray(payload) ? payload : (payload?.data ?? []);
  const kw = payload?.keyword ?? (typeof payload === "string" ? payload : searchKeyword.value);

  isSearching.value = true;
  currentPage.value = 1;
  searchKeyword.value = kw;

  // update URL with search and page
  router.replace({ query: { ...currentRoute.query, search: kw, page: currentPage.value } });
  displayedProjects.value = Array.isArray(data) ? data : [];
};

const clearSearch = async function () {
  isSearching.value = false;
  currentPage.value = 1;

  const newQuery = { ...currentRoute.query };
  delete newQuery.search;
  newQuery.page = currentPage.value;

  await router.replace({ query: newQuery });

  // reload fallback projects using the safe loader
  await loadFeaturedProjects();
  displayedProjects.value = [...projectData, ...featuredProjectsComputed.value];
  searchKeyword.value = "";
};

/* --- Sync filters & search with route.query changes ---
   When the URL changes (for example clicking a <router-link> tag),
   update the local `filters`, `searchKeyword` and refetch when necessary.
*/
watch(() => currentRoute.query.tag, (newTag) => {
  filters.value.tag = newTag ? (Array.isArray(newTag) ? newTag[0] : newTag) : "all";
  currentPage.value = 1;
});

watch(() => currentRoute.query.year, (newYear) => {
  filters.value.year = newYear ? (Array.isArray(newYear) ? newYear[0] : newYear) : "all";
  currentPage.value = 1;
});

watch(() => currentRoute.query.sort, (newSort) => {
  filters.value.sortKey = newSort ? (Array.isArray(newSort) ? newSort[0] : newSort) : "created_desc";
});

/* watch search query: if a search query appears in URL, run the search; if cleared, restore default list */
watch(() => currentRoute.query.search, async (newSearch) => {
  const kw = newSearch ? (Array.isArray(newSearch) ? newSearch[0] : newSearch) : "";
  searchKeyword.value = kw;

  if (kw) {
    isSearching.value = true;
    currentPage.value = 1;
    const data = await fetchProjectsOnServer(1, itemsPerPage.value, kw, false);
    displayedProjects.value = Array.isArray(data) ? data : [];
  } else {
    // search cleared -> reload default
    isSearching.value = false;
    await loadFeaturedProjects();
    displayedProjects.value = [...projectData, ...featuredProjectsComputed.value];
  }
});

/* --- Initial mount: fetch server projects when needed --- */
onMounted(async () => {
  if (searchKeyword.value) {
    isSearching.value = true;
    currentPage.value = 1;
    const data = await fetchProjectsOnServer(1, itemsPerPage.value, searchKeyword.value, false);
    displayedProjects.value = Array.isArray(data) ? data : [];
  } else {
    await loadFeaturedProjects();
    displayedProjects.value = [...projectData, ...featuredProjectsComputed.value];
  }
});

function onPageChange(newPageNumber) {
  currentPage.value = newPageNumber;
  router.replace({ query: { ...currentRoute.query, page: newPageNumber } });
}
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <BaseSearch
          :keyword="searchKeyword"
          :currentPage="currentPage"
          :totalPages="totalPages"
          :itemsPerPage="itemsPerPage"
          :search="fetchProjectsOnServer"
          :buttonSearch="true"
          @search="onSearch"
          @clear="clearSearch"
      />

      <!-- filter/sort -->
      <FilterSort
          :availableTags="availableTags"
          :availableYears="availableYears"
          :initialFilters="filters"
          @change="onFilterChange"
          @clear="onFilterClear"
      />

      <div v-if="sbLoading" class="loading-state">
        <span class="loading-spinner"></span>
        <span>Loading projects…</span>
      </div>
      <div v-else-if="sbError" class="muted error-text">
        Failed to load remote projects: {{ sbError }}
      </div>

      <h1 v-if="initialFilterYear && initialFilterYear !=='all'">Projects for {{initialFilterYear}}</h1>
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

      <BasePagination
          :page="currentPage"
          :totalPages="totalPages"
          :showPageText="false"
          @change="onPageChange"
      />
    </div>
  </section>
</template>

<style scoped>
.projects {
  background-color: var(--bg-color);
}

.error-text {
  color: var(--color-error, #c0392b);
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--text-light);
  margin-bottom: 1.5rem;
}

.loading-spinner {
  display: inline-block;
  width: 1.25rem;
  height: 1.25rem;
  border: 2px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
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
</style>
