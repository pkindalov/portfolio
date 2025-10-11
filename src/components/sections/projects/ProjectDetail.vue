<script setup>
import {ref, onMounted, computed} from "vue";
import {useRoute} from "vue-router";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import Carousel from "@/components/ui/Carousel.vue";
import Tag from "@/components/ui/Tag.vue";
import {useAuthStore} from "@/stores/auth.js";
import {useProjectsStore} from "@/stores/projects.js";
import EditorImagesManager from "@/components/ui/EditorImagesManager.vue";
import {stripPreCodeTagsKeepContent} from "@/utils/common.js";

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

onMounted(() => {
  try {
    store.loadProjectByIdOrSlug(projectIdOrSlug);
  } catch (e) {
    store.project = null;
  }
});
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


  <section v-if="loading || loadError || !project">
    <p v-if="loading">Loading…</p>
    <p v-if="loadError">{{ loadError }}</p>
    <div v-if="!project">
        <router-link class="back-button" to="/projects">Check other project</router-link>
    </div>
  </section>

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

section:not(.project-detail) {
  max-width: 1150px;
  margin: 10rem auto;
  padding: 1.25rem 1rem;
  border-radius: 12px;
  background: linear-gradient(180deg, #ffffff, #fbfdff);
  border: 1px solid rgba(14, 165, 233, 0.06);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
  color: #0f172a;
  text-align: center;
  font-size: 1.05rem;
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  position: relative;
  animation: fadeIn 220ms ease;
}

/* subtle icon before the message (keeps markup unchanged) */
section:not(.project-detail)::before {
  content: "🔎";
  font-size: 2rem;
  display: block;
  margin-bottom: 0.35rem;
}

/* slightly larger, bolder main text */
section:not(.project-detail) {
  font-weight: 600;
  color: #111827;
}

/* secondary line style if some messages are longer */
section:not(.project-detail) {
  white-space: pre-wrap;
  word-break: break-word;
}

/* Loading specific tweak: make the text lighter and italic */
section:not(.project-detail):first-of-type {
  /* This targets the first fallback in DOM order (your Loading… element) */
  font-style: italic;
  color: #374151;
}

/* small helper to make error-looking messages feel distinct when they occur:
   if an error string exists, its text content will likely be longer; make it normal weight */
section:not(.project-detail):nth-of-type(2) {
  /* this will commonly target the loadError slot (2nd fallback) */
  font-weight: 500;
  color: #b91c1c; /* a subtle error color */
  border: 1px solid rgba(185, 28, 28, 0.08);
  background: linear-gradient(180deg, #fff7f7, #fffafa);
}

/* "Project not found." styling — keep it friendly */
section:not(.project-detail):last-of-type {
  /* last fallback (usually Project not found) */
  background: linear-gradient(180deg, #fff, #fbfbff);
  border: 1px solid rgba(99, 102, 241, 0.06); /* subtle indigo hint */
  color: #111827;
  padding: 1.5rem 1.25rem;
  font-size: 1.15rem;
  border-radius: 14px;
}

/* small responsive adjustments */
@media (max-width: 640px) {
  section:not(.project-detail) {
    margin: 5rem 1rem;
    padding: 1rem;
    font-size: 1rem;
  }

  section:not(.project-detail)::before {
    font-size: 1.6rem;
  }
}

/* tiny fade-in animation */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

</style>
