<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";

import projects from "@/data/projectData";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import Carousel from "@/components/ui/Carousel.vue";
import Tag from "@/components/ui/Tag.vue";
import { supabase } from "@/supabase.js";
import { useAuthStore } from "@/stores/auth.js";

const route = useRoute();
const identifier = route.params.id; // could be numeric id, uuid, or slug

const project = ref(null);
const loading = ref(false);
const loadError = ref(null);

const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);

function normalizeRow(row) {
  // handle related category returned by PostgREST/Supabase (array or object)
  const relatedCat =
      row.project_categories &&
      (Array.isArray(row.project_categories)
          ? row.project_categories[0]
          : row.project_categories);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    alt: row.alt ?? row.title ?? "",
    cover_image: row.cover_image ?? null,
    img: row.cover_image ?? (Array.isArray(row.images) && row.images[0]) ?? null,
    images: Array.isArray(row.images) ? row.images : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    _source: "supabase",
    category: {
      id: row.category_id ?? null,
      name: relatedCat?.name ?? row.category_name ?? null,
    },
  };
}

const selectWithCategory =
    "id,slug,title,description,alt,cover_image,images,tags,category_id,project_categories(name)";

async function loadProject() {
  loading.value = true;
  loadError.value = null;
  project.value = null;

  if (!identifier) {
    loadError.value = "Missing project identifier.";
    loading.value = false;
    return;
  }

  try {
    // 1) Try local static data by numeric id or slug
    const maybeNumber = Number(identifier);
    let found = null;

    if (!Number.isNaN(maybeNumber)) {
      found =
          projects.find((p) => p.id === maybeNumber) ||
          projects.find((p) => String(p.id) === String(identifier));
    }

    if (!found) {
      found = projects.find((p) => p.slug === identifier);
    }

    if (found) {
      // normalize local shape to ensure `images`, `img`, and category exist
      project.value = {
        ...found,
        images: found.images ?? [],
        img: found.img ?? found.cover_image ?? found.images?.[0] ?? null,
        _source: "local",
        category: {
          id: found.category_id ?? null,
          name: found.category_name ?? found.category ?? null,
        },
      };
      loading.value = false;
      return;
    }

    // 2) Try Supabase by id (works for UUID or numeric string)
    let { data, error } = await supabase
        .from("projects")
        .select(selectWithCategory)
        .eq("id", identifier)
        .single();

    if (error) {
      console.warn("supabase id lookup:", error.message ?? error);
    }
    if (data) {
      project.value = normalizeRow(data);
      loading.value = false;
      return;
    }

    // 3) Try Supabase by slug
    ({ data, error } = await supabase
        .from("projects")
        .select(selectWithCategory)
        .eq("slug", identifier)
        .single());

    if (error) {
      console.warn("supabase slug lookup:", error.message ?? error);
    }
    if (data) {
      project.value = normalizeRow(data);
      loading.value = false;
      return;
    }

    // Not found anywhere
    loadError.value = "Project not found.";
  } catch (err) {
    console.error("loadProject error", err);
    loadError.value = err?.message ?? "Failed to load project";
  } finally {
    loading.value = false;
  }
}

onMounted(loadProject);
</script>

<template>
  <section class="project-detail" v-if="project">
    <h1 class="project-title">{{ project.title }}</h1>

    <p v-if="project.category?.name" class="project-category">
      Category: {{ project.category.name }}
    </p>

    <Carousel v-if="project.images.length > 0" :project="project" />
    <div class="image-container" v-else>
      <img
          :src="project?.cover_image ? project?.cover_image : projectDefaultImg"
          :alt="project.alt || 'project image'"
          class="project-image"
      />
    </div>

    <p class="description">{{ project.description }}</p>

    <div class="tags">
      <Tag v-for="(tag, index) in project.tags" :key="index">{{ tag }}</Tag>
    </div>

    <router-link to="/projects" class="back-button">← Back to Projects</router-link>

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
