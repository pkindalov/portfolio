<template>
  <section class="project-detail" v-if="project">
    <h1 class="project-title">{{ project.title }}</h1>

    <div class="carousel">
      <button class="nav-button left" @click="prevImage">‹</button>

      <div class="image-container">
        <img
            :src="project.images[currentImageIndex]"
            :alt="project.alt"
            class="project-image"
        />
      </div>

      <button class="nav-button right" @click="nextImage">›</button>
    </div>

    <div class="dots">
      <span
          v-for="(img, index) in project.images"
          :key="index"
          :class="{ active: index === currentImageIndex }"
          @click="currentImageIndex = index"
      ></span>
    </div>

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
import { computed, ref, onMounted, onBeforeUnmount } from "vue";
import projects from "@/data/projectData";

const route = useRoute();
const projectId = parseInt(route.params.id);
const project = computed(() => projects.find(p => p.id === projectId));

const currentImageIndex = ref(0);

function nextImage() {
  if (!project.value) return;
  currentImageIndex.value =
      (currentImageIndex.value + 1) % project.value.images.length;
}

function prevImage() {
  if (!project.value) return;
  currentImageIndex.value =
      (currentImageIndex.value - 1 + project.value.images.length) %
      project.value.images.length;
}

function handleKeydown(e) {
  if (e.key === "ArrowRight") nextImage();
  if (e.key === "ArrowLeft") prevImage();
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
});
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

.carousel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-container {
  width: 100%;
  max-width: 700px;
  height: 400px; /* Fixed height */
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
}

.project-image {
  width: 100%;
  height: 400px; /* fixed height */
  object-fit: cover; /* crops nicely */
  border-radius: 12px;
}

.nav-button {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.8);
  border: none;
  font-size: 2rem;
  cursor: pointer;
  padding: 0.4rem 0.8rem;
  border-radius: 50%;
  transition: background 0.2s;
}

.nav-button:hover {
  background: rgba(255, 255, 255, 1);
}

.left {
  left: 10px;
}

.right {
  right: 10px;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
  margin: 0.8rem 0;
}

.dots span {
  width: 10px;
  height: 10px;
  background: #ddd;
  border-radius: 50%;
  cursor: pointer;
}

.dots span.active {
  background: #555;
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
