<script setup>
import {ref, onMounted, computed} from "vue";
import {useRoute} from "vue-router";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import Carousel from "@/components/ui/Carousel.vue";
import Tag from "@/components/ui/Tag.vue";
import {useAuthStore} from "@/stores/auth.js";
import {useProjectsStore} from "@/stores/projects.js";
import EditorImagesManager from "@/components/ui/EditorImagesManager.vue";
import { stripPreCodeTagsKeepContent } from "@/utils/common.js";

const store = useProjectsStore();
const route = useRoute();
const projectIdOrSlug = route.params.id; // could be numeric id, uuid, or slug

const project = computed(() => store.project)
const loading = computed(() => store.isLoading);
const loadError = computed(() => store.loadingError);

const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);

function onImagesChanged() {
  store.loadProjectByIdOrSlug(projectIdOrSlug);
}

onMounted(() => store.loadProjectByIdOrSlug(projectIdOrSlug))
</script>

<template>
  <section class="project-detail" v-if="project">
    <h1 class="project-title">{{ project.title }}</h1>

    <p v-if="project.category?.name" class="project-category">
      Category: {{ project.category.name }}
    </p>

    <Carousel v-if="project.images.length > 0" :project="project"/>
    <div class="image-container" v-else>
      <img
          :src="project?.cover_image ? project?.cover_image : projectDefaultImg"
          :alt="project.alt || 'project image'"
          class="project-image"
      />
    </div>

    <div v-if="isAdmin" class="editImgCont">
      <EditorImagesManager :projectId="project.id" :slug="project.slug" @changed="onImagesChanged"/>
    </div>
    <div class="description" v-html="stripPreCodeTagsKeepContent(project.description)"></div>

    <div class="tags">
      <Tag v-for="(tag, index) in project.tags" :key="index">{{ tag }}</Tag>
    </div>

    <router-link to="/projects" class="back-button"
    >← Back to Projects
    </router-link
    >

    <router-link
        v-if="isAdmin"
        :to="`/admin/projects/${project.id}/edit`"
        class="back-button"
    >
      Edit
    </router-link>
  </section>

  <p v-else-if="loading">Loading…</p>
  <p v-else-if="loadError">{{ loadError }}</p>
  <p v-else>Project not found.</p>
</template>

<style scoped>
.project-detail {
  padding: 2rem;
  max-width: 800px;
  margin: 5rem auto;
}

.project-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.project-category {
  font-size: 0.95rem;
  margin-bottom: 1rem;
  color: #555;
}

.description {
  font-size: 1.1rem;
  line-height: 1.6;
  margin-top: 2rem;
  margin-bottom: 1.5rem;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2rem;
}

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

.image-container {
  width: 100%;
  max-width: 100%;
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
}

.project-image {
  width: 100%;
  height: 400px;
  object-fit: cover;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.project-image:hover {
  transform: scale(1.02);
}
</style>
