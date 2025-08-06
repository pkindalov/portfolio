<template>
  <section class="project-detail" v-if="project">
    <h1 class="project-title">{{ project.title }}</h1>
    <img :src="project.img" :alt="project.alt" class="project-image" />
    <p class="description">{{ project.description }}</p>

    <div class="tags">
      <span v-for="(tag, index) in project.tags" :key="index" class="tag">
        {{ tag }}
      </span>
    </div>

    <router-link to="/projects" class="back-button">
      ← Back to Projects
    </router-link>
  </section>
  <p v-else>Project not found.</p>
</template>

<script setup>
import { useRoute } from "vue-router";
import { computed } from "vue";
import projects from "@/data/projectData";

const route = useRoute();
const projectId = parseInt(route.params.id);
const project = computed(() => projects.find(p => p.id === projectId));
</script>

<style scoped>
.project-detail {
  padding: 2rem;
  max-width: 800px;
  margin: 5rem auto;
}

.project-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 1rem;
}

.project-image {
  width: 100%;
  border-radius: 12px;
  margin-bottom: 1.5rem;
}

.description {
  font-size: 1.1rem;
  line-height: 1.6;
  margin-bottom: 1.5rem;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2rem;
}

.tag {
  background: #f0f0f0;
  padding: 0.4rem 0.8rem;
  border-radius: 999px;
  font-size: 0.85rem;
  color: #333;
}

/* ✨ Stylish back button */
.back-button {
  display: inline-block;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  background-color: #f9fafb;
  color: #333;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.25s ease;
  border: 1px solid #e5e7eb;
}

.back-button:hover {
  background-color: #e5e7eb;
  color: #111;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}
</style>
