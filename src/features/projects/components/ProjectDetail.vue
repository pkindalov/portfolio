<script setup>
import { ref, onMounted, computed, nextTick, watch, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import projectDefaultImg from "@/assets/images/projects_default.webp";
import BaseCarousel from "@/shared/components/ui/BaseCarousel.vue";
import BaseTag from "@/shared/components/ui/BaseTag.vue";
import DonationButtons from "@/shared/components/ui/DonationButtons.vue";
import { useAuthStore } from "@/features/admin/stores/auth.js";
import { useProjectsStore } from "@/features/projects/stores/projects.js";
import EditorImagesManager from "@/shared/components/ui/EditorImagesManager.vue";
import BaseLightbox from "@/shared/components/ui/BaseLightbox.vue";
import DOMPurify from "dompurify";
import { stripPreCodeTagsKeepContent } from "@/shared/utils/common.js";

const store = useProjectsStore();
const route = useRoute();
const projectIdOrSlug = route.params.id; // could be numeric id, uuid, or slug

const project = computed(() => store.project);
const loading = computed(() => store.isLoading);
const loadError = computed(() => store.loadingError);

const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);

const onImagesChanged = function () {
  store.loadProjectByIdOrSlug(projectIdOrSlug);
};

// console.log(store.project);
onMounted(() => {
  try {
    store.loadProjectByIdOrSlug(projectIdOrSlug);
  } catch {
    store.project = null;
  }
});

const descriptionRef = ref(null);
let detachListeners = () => {};

const lightboxOpen = ref(false);
const lightboxIndex = ref(0);
const lightboxImages = ref([]); // array of src strings or objects

const openLightbox = (index = 0) => {
  if (!lightboxImages.value || !lightboxImages.value.length) return;
  lightboxIndex.value = Math.max(0, Math.min(index, lightboxImages.value.length - 1));
  lightboxOpen.value = true;
};

const attachDescriptionImageHandlers = async () => {
  if (typeof detachListeners === 'function') detachListeners();

  await nextTick();
  const container = descriptionRef.value;
  if (!container) {
    lightboxImages.value = [];
    detachListeners = () => {};
    return;
  }

  const imgs = Array.from(container.querySelectorAll("img")).filter(i => i.getAttribute("src"));
  const srcs = imgs.map(i => i.getAttribute("src")).filter(Boolean);
  lightboxImages.value = srcs.map(s => ({ src: s }));

  const srcToIndex = new Map(srcs.map((s, i) => [s, i]));
  const attached = [];

  imgs.forEach((imgEl) => {
    imgEl.classList.add("description-img--clickable");
    imgEl.setAttribute("role", "button");
    imgEl.setAttribute("tabindex", "0");

    const onClick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const src = imgEl.getAttribute("src");
      const idx = srcToIndex.has(src) ? srcToIndex.get(src) : 0;
      openLightbox(idx);
    };

    const onKeydown = (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        const src = imgEl.getAttribute("src");
        const idx = srcToIndex.has(src) ? srcToIndex.get(src) : 0;
        openLightbox(idx);
      }
    };

    imgEl.addEventListener("click", onClick);
    imgEl.addEventListener("keydown", onKeydown);

    attached.push({ el: imgEl, onClick, onKeydown });
  });

  detachListeners = () => {
    attached.forEach(({ el, onClick, onKeydown }) => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKeydown);
      el.classList.remove("description-img--clickable");
      el.removeAttribute("role");
      el.removeAttribute("tabindex");
    });
    detachListeners = () => {};
  };
};

watch(
    () => project.value && project.value.description,
    async () => {
      await nextTick();
      attachDescriptionImageHandlers();
    },
    { immediate: true }
);

onMounted(() => {
  nextTick().then(attachDescriptionImageHandlers);
});

onBeforeUnmount(() => {
  if (typeof detachListeners === 'function') detachListeners();
});

const donationLinks = {
  paypal: import.meta.env.VITE_PAYPAL_URL || "https://www.paypal.com/paypalme/pkindalov",
  kofi: import.meta.env.VITE_KOFI_URL || "https://ko-fi.com/pkindalov",
  revolut: import.meta.env.VITE_REVOLUTE_URL || "https://revolut.me/pkindalov",
  text: "Enjoy this project? Small donations keep the work going — any support is appreciated!"
};

</script>

<template>
  <section class="project-detail" v-if="project">
    <h1 class="project-title">{{ project.title }}</h1>

    <div>
      <p v-if="project.category?.name" class="project-category">
        Category: {{ project.category.name }}
        <i class="fa-solid fa-circle-info"
           :title="project?.category?.description || 'No description'"
           tabindex="0"
           aria-label="Category info"></i>
      </p>
    </div>

    <BaseCarousel v-if="project.images && project.images.length > 0" :project="project" />
    <div class="image-container" v-else>
      <img
          :src="project?.cover_image ? project?.cover_image : projectDefaultImg"
          :alt="project.alt || 'project image'"
          class="project-image"
      />
    </div>

    <div v-if="isAdmin" class="editImgCont">
      <EditorImagesManager :projectId="project.id" :slug="project.slug" @changed="onImagesChanged" />
    </div>

    <div
        ref="descriptionRef"
        class="description"
        v-html="DOMPurify.sanitize(stripPreCodeTagsKeepContent(project.description))"
    ></div>

    <div class="tags">
      <BaseTag
          v-for="tag in project.tags || []"
          :key="tag"
          :to="{ path: '/projects', query: { page: 1, tag } }"
      >
        {{ tag }}
      </BaseTag>

    </div>

    <div class="controls-row">
      <router-link to="/projects" class="back-button">← Back to Projects</router-link>

      <router-link
          v-if="isAdmin"
          :to="`/admin/projects/${project.id}/edit`"
          class="back-button"
      >
        Edit
      </router-link>
    </div>

    <DonationButtons
        :kofi="donationLinks.kofi"
        kofiMode="button"
        :paypal="donationLinks.paypal"
        :revolut="donationLinks.revolut"
        :isAdmin="isAdmin"
        :hideForAdmin="false"
        :delay="0"
        text="Enjoy this project? Small donations keep the work going — any support is appreciated!"
    />

  </section>

  <section v-if="loading || loadError || !project" class="project-status">
    <div v-if="loading" class="loading-state" role="status" aria-live="polite">
      <span class="loading-spinner"></span>
      <span>Loading project…</span>
    </div>
    <div v-else class="status-card">
      <h1 class="load-error">{{ loadError || "Project not found" }}</h1>
      <p class="status-hint">It may have been moved or isn't published yet.</p>
      <router-link class="back-button" to="/projects">Check other project</router-link>
    </div>
  </section>



  <BaseLightbox
      :images="lightboxImages"
      v-model="lightboxOpen"
      :startIndex="lightboxIndex"
  />
</template>

<style scoped>
.project-detail {
  padding: 2rem;
  max-width: 50rem;
  margin: 7rem auto 5rem;
}

.project-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.project-category {
  font-size: 0.95rem;
  margin-bottom: 1rem;
  color: var(--text-light);
}

.description {
  font-size: 1.1rem;
  line-height: 1.6;
  margin-top: 2rem;
  margin-bottom: 1.5rem;
}

.description img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  box-shadow: 0 6px 20px rgba(2,6,23,0.06);
  display: block;
  margin: 0.75rem 0;
}

.description :deep(.description-img--clickable) {
  cursor: pointer;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2rem;
}

.controls-row {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  margin-top: 1.5rem;
}

.back-button {
  display: inline-block;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  background-color: var(--card-bg);
  color: var(--text-dark);
  text-decoration: none;
  font-weight: 500;
  transition: all 0.2s ease-in-out;
  border: 1px solid var(--border-color);
}
.back-button:hover {
  transform: translateY(-1px);
  border-color: var(--primary-color);
}
.back-button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
.back-button:active { transform: translateY(0); }

.status-card .back-button {
  background-color: var(--primary-dark);
  border-color: var(--primary-dark);
  color: var(--card-bg);
}
.status-card .back-button:hover {
  background-color: var(--text-dark);
  border-color: var(--text-dark);
}

.image-container {
  width: 100%;
  max-width: 100%;
  height: 25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
}

.project-image {
  width: 100%;
  height: 25rem;
  object-fit: cover;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.3s ease;
}
.project-image:hover { transform: scale(1.02); }

.project-status {
  padding: 2rem;
  max-width: 50rem;
  min-height: 60vh;
  margin: 7rem auto 5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: 100%;
  max-width: 32rem;
  padding: clamp(2rem, 6vw, 3rem) 2rem;
  text-align: center;
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: var(--card-shadow);
}

.status-hint {
  margin: 0 0 0.5rem;
  color: var(--text-light);
  line-height: 1.5;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--text-light);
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

.load-error {
  margin: 0;
  font-size: clamp(1.5rem, 4vw, 1.75rem);
  color: var(--text-dark);
}

@media (max-width: 640px) {
  .description { font-size: 1rem; }
  .project-detail { margin: 7rem 1rem 2rem; padding: 1.5rem; }
}
</style>
