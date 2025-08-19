<script setup>
import ProjectCard from "@/components/sections/projects/ProjectCard.vue";
import projectData from "@/data/projectData";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import { computed, ref, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { supabase } from "@/supabase.js";

/* router / page state (keeps same behavior as your original) */
const route = useRoute();
const router = useRouter();

const rawPage = route.query.page;
const initialPage = Array.isArray(rawPage) ? +rawPage[0] : +rawPage;
const currentPage = ref(isNaN(initialPage) ? 1 : initialPage);

watch(
  () => route.query.page,
  (newPage) => {
    const page = Array.isArray(newPage) ? newPage[0] : newPage;
    const pageNumber = parseInt(page);
    currentPage.value = isNaN(pageNumber) ? 1 : pageNumber;
  },
);

const goToPage = function (page) {
  const actualPageNum = Math.min(Math.max(page, 1), totalPages.value);
  router.replace({ query: { ...route.query, page: actualPageNum } });
};

const projectsPerPage = ref(3);

/* --- Supabase fetch state --- */
const sbLoading = ref(false);
const sbError = ref(null);
const sbProjects = ref([]);

/* Fetch all projects from Supabase and normalize them */
async function fetchSupabaseProjects() {
  sbLoading.value = true;
  sbError.value = null;
  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "id, slug, title, description, alt, cover_image, images, tags, created_at",
      )
      .order("created_at", { ascending: false });

    if (error) throw error;
    sbProjects.value = Array.isArray(data)
      ? data.map((row) => ({
          // normalize to the same shape your local data uses
          id: row.id,
          slug: row.slug ?? `sb-${row.id}`,
          img: row.cover_image ?? projectDefaultImg,
          alt: row.alt ?? row.title ?? "Project",
          title: row.title ?? "(untitled)",
          tags: Array.isArray(row.tags) ? row.tags : [],
          description: row.description ?? "",
          // preserve original raw object if you need other fields later
          _raw: row,
        }))
      : [];
  } catch (err) {
    console.error("fetchSupabaseProjects error", err);
    sbError.value = err?.message ?? "Failed to load projects from Supabase";
  } finally {
    sbLoading.value = false;
  }
}

/* --- combine local + supabase sources --- */
/* Keep local data first (featured static ones), then Supabase projects after.
   You can change merge order if you prefer showing Supabase first. */
const combinedProjects = computed(() => {
  // Avoid accidental id collision by keeping ids as-is.
  // If you want to dedupe by slug, add filtering here.
  return [...projectData, ...sbProjects.value];
});

/* pagination computed values derived from combinedProjects */
const totalPages = computed(() =>
  Math.max(1, Math.ceil(combinedProjects.value.length / projectsPerPage.value)),
);

const paginatedProjects = computed(() => {
  const start = (currentPage.value - 1) * projectsPerPage.value;
  return combinedProjects.value.slice(start, start + projectsPerPage.value);
});

const nextPage = function () {
  goToPage(currentPage.value + 1);
};

const prevPage = function () {
  goToPage(currentPage.value - 1);
};

/* initial load */
onMounted(() => {
  fetchSupabaseProjects();
});
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>

      <div v-if="sbLoading" class="muted">Loading projects from server…</div>
      <div v-else-if="sbError" class="muted" style="color: #c0392b">
        Failed to load remote projects: {{ sbError }}
      </div>

      <div class="projects-grid">
        <ProjectCard
          v-for="project in paginatedProjects"
          :key="project.id + '-' + (project.slug ?? '')"
          :img="project.img"
          :alt="project.alt"
          :title="project.title"
          :tags="project.tags"
          :description="project.description"
          :id="project.id"
        />
      </div>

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
