<script setup>
import Tag from "@/components/ui/Tag.vue";
import projectDefaultImg from "@/assets/images/projects_default.jpg";

defineProps({
  id: Number,
  img: {
    type: String,
    default: projectDefaultImg
  },
  alt: String,
  title: String,
  tags: Array,
  description: String,
});
</script>

<template>
  <router-link :to="`/projects/${id}`" class="project-card">
    <div class="project-image">
      <img :src="img" :alt="alt" />
    </div>
    <div class="project-content">
      <div class="project-tags">
        <Tag v-for="(tag, index) in tags" :key="index">{{ tag }}</Tag>
      </div>
      <h3 class="project-title">{{ title }}</h3>
      <div class="project-description" v-html="description"></div>
    </div>
  </router-link>
</template>

<style scoped>
.project-card {
  background-color: var(--card-bg);
  border-radius: var(--border-radius);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
}

.project-card:hover {
  transform: translateY(-8px);
  box-shadow: var(--shadow-lg);
}

.project-image {
  height: 200px;
  overflow: hidden;
}

.project-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.project-card:hover .project-image img {
  transform: scale(1.05);
}

.project-content {
  padding: 1.5rem;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.project-title {
  margin-bottom: 0.75rem;
  font-size: 1.25rem;
}

.project-description {
  color: var(--text-light);
  margin-bottom: 1.5rem;
  font-size: 0.95rem;
}

</style>
