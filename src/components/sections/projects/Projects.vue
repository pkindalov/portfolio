<script setup>
import ProjectCard from "@/components/sections/projects/ProjectCard.vue";
import projectData from "@/data/projectData";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

// Pagination state
// const currentPage = ref(1);
// Initialize currentPage from URL query, defaulting to 1

const rawPage = route.query.page;
const initialPage = Array.isArray(rawPage) ? +rawPage[0] : +rawPage;
const currentPage = ref(isNaN(initialPage) ? 1 : initialPage);
// Whenever the query changes, keep currentPage in sync
watch(
  () => route.query.page,
  (newPage) => {
    const pg = Array.isArray(newPage) ? newPage[0] : newPage;
    const n = parseInt(pg);
    currentPage.value = isNaN(n) ? 1 : n;
  },
);

const goToPage = function (page) {
  const actualPageNum = Math.min(Math.max(page, 1), totalPages.value);
  router.replace({ query: { ...route.query, page: actualPageNum } });
};

const projectsPerPage = ref(3);

// Compute total pages
const totalPages = computed(() =>
  Math.ceil(projectData.length / projectsPerPage.value),
);

// Slice the data for the current page
const paginatedProjects = computed(() => {
  const start = (currentPage.value - 1) * projectsPerPage.value;
  return projectData.slice(start, start + projectsPerPage.value);
});

// Navigation methods
const nextPage = function () {
  goToPage(currentPage.value + 1);
  // if (currentPage.value < totalPages.value) currentPage.value++;
};

const prevPage = function () {
  goToPage(currentPage.value - 1);
  // if (currentPage.value > 1) currentPage.value--;
};
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>

      <div class="projects-grid">
        <ProjectCard
          v-for="project in paginatedProjects"
          :key="project.id"
          :img="project.img"
          :alt="project.alt"
          :title="project.title"
          :tags="project.tags"
          :description="project.description"
          :id="project.id"
        />
      </div>

      <!-- Pagination Controls -->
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

.center-button {
  text-align: center;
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

/* Pagination Styles */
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
