<script setup>
import ProjectCard from "@/features/projects/components/ProjectCard.vue";
import { useProjectsStore } from "@/features/projects/stores/projects.js";
import projectData from "@/features/projects/data/projectData.js";
import { stripPreCodeTagsKeepContent } from "@/shared/utils/common.js";
import { computed, onMounted, ref } from "vue";

const store = useProjectsStore();
const isLoading = ref(false);

const featured = computed(() => {
  return Array.isArray(store.featuredProjects) && store.featuredProjects.length
    ? store.featuredProjects
    : projectData.slice(0, 3);
});

onMounted(async () => {
  isLoading.value = true;
  try {
    await store.fetchProjectsByCount(3);
  } catch (err) {
    console.error("Failed to fetch featured projects:", err);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>

      <div v-if="isLoading" class="loading-state">
        <span class="loading-spinner"></span>
        <span>Loading projects…</span>
      </div>

      <div v-else class="projects-grid">
        <ProjectCard
          v-for="project in featured"
          :key="project.id + '-' + (project.slug ?? '')"
          :img="project.img"
          :alt="project.alt"
          :title="project.title"
          :tags="project.tags"
          :description="stripPreCodeTagsKeepContent(project.description)"
          :id="project.id"
        />
      </div>

      <div class="center-button">
        <router-link to="/projects" class="outline-button">View All Projects</router-link>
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
  margin-bottom: 3rem;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--text-light);
  margin-bottom: 3rem;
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
</style>
