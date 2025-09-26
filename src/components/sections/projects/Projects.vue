<script setup>
import ProjectCard from "@/components/sections/projects/ProjectCard.vue";
import projectData from "@/data/projectData";
import { computed, ref, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import {useProjectsStore} from "@/stores/projects.js";
import Search from "@/components/ui/Search.vue";

const route = useRoute();
const router = useRouter();
const store = useProjectsStore();
const sbProjects = computed(() => {
  return Array.isArray(store.featuredProjects) && store.featuredProjects.length
      ? store.featuredProjects
      : projectData.slice(0, 3);
});

// parse initial page safely
const rawPage = route.query.page;
const initialPage = Array.isArray(rawPage) ? +rawPage[0] : +rawPage;
const currentPage = ref(isNaN(initialPage) ? 1 : initialPage);
const itemsPerPage = ref(10);
const isSearching = ref(false);

// parse initial search keyword safely (route.query.search may be array)
const rawSearch = route.query.search;
const initialKeyword = Array.isArray(rawSearch) ? rawSearch[0] : rawSearch || "";
const keyword = ref(initialKeyword);

const displayedProjects = ref([...projectData, ...sbProjects.value]);

watch(
    () => route.query.page,
    (newPage) => {
      const page = Array.isArray(newPage) ? newPage[0] : newPage;
      const pageNumber = parseInt(page);
      currentPage.value = isNaN(pageNumber) ? 1 : pageNumber;
    },
);

watch(sbProjects, (newVal) => {
  if (!isSearching.value) displayedProjects.value = [...projectData, ...newVal]
})

const goToPage = function (page) {
  const actualPageNum = Math.min(Math.max(page, 1), totalPages.value);
  router.replace({ query: { ...route.query, page: actualPageNum } });
};

const projectsPerPage = ref(3);
const sbLoading = ref(false);
const sbError = ref(null);

// const combinedProjects = computed(() => {
//   return [...projectData, ...sbProjects.value];
// });

const totalPages = computed(() =>
    Math.max(1, Math.ceil(displayedProjects.value.length / projectsPerPage.value))
)

const paginatedProjects = computed(() => {
  const start = (currentPage.value - 1) * projectsPerPage.value
  return displayedProjects.value.slice(start, start + projectsPerPage.value)
})

const nextPage = function () {
  goToPage(currentPage.value + 1);
};

const prevPage = function () {
  goToPage(currentPage.value - 1);
};

const initialFetch = async function() {
  if (isSearching.value) return;
  await store.fetchProjectsByCount();
  displayedProjects.value = [...projectData, ...sbProjects.value]
}

// stable search function to pass to Search
const doSearch = (...args) => store.fetchProjects(...args);

const onSearch = function (payload) {
  // payload is { data: [...], keyword: 'term' }
  const data = Array.isArray(payload) ? payload : (payload?.data ?? []);
  const kw = payload?.keyword ?? (typeof payload === "string" ? payload : keyword.value);

  isSearching.value = true;
  currentPage.value = 1;
  keyword.value = kw;

  // update URL with search term and reset page to 1
  router.replace({ query: { ...route.query, search: kw, page: currentPage.value } });
  displayedProjects.value = Array.isArray(data) ? data : [];
}

const clearSearch = async function() {
  isSearching.value = false;
  currentPage.value = 1;

  // remove the 'search' query param from URL
  const newQuery = { ...route.query };
  delete newQuery.search;
  newQuery.page = currentPage.value;
  await router.replace({ query: newQuery });

  await initialFetch();
  keyword.value = "";
}

/* initial load — if there's a search query in the URL, perform it */
onMounted( async () => {
  if (keyword.value) {
    // perform initial search from URL
    isSearching.value = true;
    currentPage.value = 1;
    const data = await doSearch(1, itemsPerPage.value, keyword.value, false);
    displayedProjects.value = Array.isArray(data) ? data : [];
  } else {
    await initialFetch();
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
        <button @click="prevPage" :disabled="currentPage === 1">Prev</button>
        <span>Page {{ currentPage }} of {{ totalPages }}</span>
        <button @click="nextPage" :disabled="currentPage === totalPages">
          Next
        </button>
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
