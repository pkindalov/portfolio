<script setup>
import { ref, onMounted, computed, nextTick, watch, onBeforeUnmount } from "vue";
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

const descriptionRef = ref(null);
const descImageElements = []; // keep references so we can detach later
let detachListeners = () => {}; // function to clear listeners

const lightboxOpen = ref(false);
const lightboxIndex = ref(0);
const lightboxImages = ref([]); // array of src strings

const openLightbox = (index = 0) => {
  if (!lightboxImages.value.length) return;
  lightboxIndex.value = Math.max(0, Math.min(index, lightboxImages.value.length - 1));
  lightboxOpen.value = true;
  // prevent background scroll
  document.body.style.overflow = "hidden";
  window.addEventListener("keydown", keydownHandler);
};

const closeLightbox = () => {
  lightboxOpen.value = false;
  document.body.style.overflow = ""; // restore
  window.removeEventListener("keydown", keydownHandler);
};

const showPrev = () => {
  if (lightboxImages.value.length <= 1) return;
  lightboxIndex.value = (lightboxIndex.value - 1 + lightboxImages.value.length) % lightboxImages.value.length;
};

const showNext = () => {
  if (lightboxImages.value.length <= 1) return;
  lightboxIndex.value = (lightboxIndex.value + 1) % lightboxImages.value.length;
};

const keydownHandler = (ev) => {
  if (!lightboxOpen.value) return;
  if (ev.key === "Escape") closeLightbox();
  else if (ev.key === "ArrowLeft") showPrev();
  else if (ev.key === "ArrowRight") showNext();
};

/* Attach click handlers to images inside the description. Called after v-html renders. */
const attachDescriptionImageHandlers = async () => {
  // first detach previous listeners if any
  detachListeners();

  await nextTick();
  const container = descriptionRef.value;
  if (!container) {
    detachListeners = () => {};
    return;
  }

  const imgs = Array.from(container.querySelectorAll("img"));
  // collect srcs (ignore images without src)
  const srcs = imgs.map(i => i.getAttribute("src")).filter(Boolean);
  lightboxImages.value = srcs;

  // map src -> index for quick lookup
  const srcToIndex = new Map(srcs.map((s, i) => [s, i]));

  const attached = [];

  imgs.forEach((imgEl) => {
    // style cursor to indicate clickability
    imgEl.style.cursor = "pointer";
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

    attached.push({
      el: imgEl,
      handlers: { onClick, onKeydown }
    });
  });

  // set detach function
  detachListeners = () => {
    attached.forEach(({ el, handlers }) => {
      el.removeEventListener("click", handlers.onClick);
      el.removeEventListener("keydown", handlers.onKeydown);
      // cleanup any inline styles or attributes if you like:
      el.style.cursor = "";
      el.removeAttribute("role");
      el.removeAttribute("tabindex");
    });
    detachListeners = () => {};
  };
};

/* Watch for project.description changes to (re)attach handlers */
watch(
    () => project.value && project.value.description,
    async (newVal) => {
      // Slight delay to allow v-html to update DOM
      await nextTick();
      attachDescriptionImageHandlers();
    },
    { immediate: true }
);

/* Also attach once on mount (in case already present) */
onMounted(() => {
  nextTick().then(attachDescriptionImageHandlers);
});

/* cleanup on unmount */
onBeforeUnmount(() => {
  detachListeners();
  window.removeEventListener("keydown", keydownHandler);
  document.body.style.overflow = "";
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

    <div
        ref="descriptionRef"
        class="description"
        v-html="stripPreCodeTagsKeepContent(project.description)"
    ></div>

    <div class="tags">
      <Tag v-for="(tag, index) in project.tags" :key="index">{{ tag }}</Tag>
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
  </section>

  <section v-if="loading || loadError || !project">
    <p v-if="loading">Loading…</p>
    <p v-if="loadError">{{ loadError }}</p>
    <div v-if="!project">
      <router-link class="back-button" to="/projects">Check other project</router-link>
    </div>
  </section>

  <!-- LIGHTBOX / MODAL -->
  <div
      v-if="lightboxOpen"
      class="lb-overlay"
      role="dialog"
      aria-modal="true"
      @click.self="closeLightbox"
  >
    <button class="lb-close" @click="closeLightbox" aria-label="Close (Esc)">✕</button>

    <div class="lb-content">
      <button v-if="lightboxImages.length > 1" class="lb-nav lb-prev" @click.stop.prevent="showPrev" aria-label="Previous image">‹</button>

      <div class="lb-image-wrap">
        <img :src="lightboxImages[lightboxIndex]" :alt="`Image ${lightboxIndex + 1}`" class="lb-image" />
        <div class="lb-counter" v-if="lightboxImages.length > 1">{{ lightboxIndex + 1 }} / {{ lightboxImages.length }}</div>
      </div>

      <button v-if="lightboxImages.length > 1" class="lb-nav lb-next" @click.stop.prevent="showNext" aria-label="Next image">›</button>
    </div>
  </div>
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

.description img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  box-shadow: 0 6px 20px rgba(2,6,23,0.06);
  display: block;
  margin: 0.75rem 0;
}

.description figure {
  margin: 0.5rem 0;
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

.lb-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 10, 15, 0.75);
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.lb-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  max-width: 1200px;
  width: 100%;
  justify-content: center;
  position: relative;
}

.lb-image-wrap {
  max-width: 90%;
  max-height: 85vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.lb-image {
  max-width: 100%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 18px 40px rgba(2,6,23,0.6);
  background: #111;
}

/* nav buttons */
.lb-nav {
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 2rem;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.lb-prev { margin-right: 0.5rem; }
.lb-next { margin-left: 0.5rem; }

.lb-nav:hover {
  transform: translateY(-2px);
  background: rgba(255,255,255,0.12);
}

/* close button */
.lb-close {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 1.05rem;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  cursor: pointer;
  z-index: 1210;
}

.lb-close:hover {
  background: rgba(255,255,255,0.12);
}

/* counter */
.lb-counter {
  position: absolute;
  bottom: 0.6rem;
  right: 0.6rem;
  background: rgba(0,0,0,0.45);
  color: #fff;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  font-size: 0.85rem;
}

/* responsive tweaks */
@media (max-width: 640px) {
  .lb-nav { width: 40px; height: 40px; font-size: 1.4rem; }
  .lb-close { top: 0.6rem; right: 0.6rem; }
  .description { font-size: 1rem; }
}
</style>
