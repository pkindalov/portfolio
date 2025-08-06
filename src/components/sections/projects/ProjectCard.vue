<script setup>
defineProps({
  id: Number,
  img: String,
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
        <span class="tag" v-for="(tag, index) in tags" :key="index">{{
          tag
        }}</span>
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

.tag {
  background-color: rgba(14, 165, 233, 0.1);
  color: var(--primary-color);
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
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

.project-links {
  display: flex;
  gap: 1rem;
}

.project-link {
  color: var(--primary-color);
  font-weight: 500;
  font-size: 0.95rem;
  position: relative;
  transition: var(--transition);
}

.project-link::after {
  content: "";
  position: absolute;
  width: 0;
  height: 1px;
  bottom: -2px;
  left: 0;
  background-color: var(--primary-color);
  transition: var(--transition);
}

.project-link:hover::after {
  width: 100%;
}
</style>
