<script setup>
import ProjectCard from "@/components/sections/projects/ProjectCard.vue";
import projectData from "@/data/projectData.js";
const featured = projectData.slice(0, 3);
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>
      <div class="projects-grid">
        <ProjectCard
          v-for="project in featured"
          :key="project.id"
          v-bind="project"
        />
      </div>
      <div class="center-button">
        <router-link to="/projects">
          <button class="outline-button">View All Projects</button>
        </router-link>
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
