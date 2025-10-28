<script setup>
import { ref, onMounted, computed, nextTick, watch, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import Carousel from "@/components/ui/Carousel.vue";
import Tag from "@/components/ui/Tag.vue";
import DonationButtons from "@/components/ui/DonationButtons.vue";
import { useAuthStore } from "@/stores/auth.js";
import { useProjectsStore } from "@/stores/projects.js";
import EditorImagesManager from "@/components/ui/EditorImagesManager.vue";
import Lightbox from "@/components/ui/Lightbox.vue";
import { stripPreCodeTagsKeepContent } from "@/utils/common.js";

const store = useProjectsStore();
const route = useRoute();
const projectIdOrSlug = route.params.id; // could be numeric id, uuid, or slug

const project = computed(() => store.project);
const loading = computed(() => store.isLoading);
const loadError = computed(() => store.loadingError);

const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);

function onImagesChanged() {
  store.loadProjectByIdOrSlug(projectIdOrSlug);
}

// console.log(store.project);
onMounted(() => {
  try {
    store.loadProjectByIdOrSlug(projectIdOrSlug);
  } catch (e) {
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
  console.debug('[ProjectDetail] openLightbox index:', lightboxIndex.value);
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

    attached.push({ el: imgEl, onClick, onKeydown });
  });

  detachListeners = () => {
    attached.forEach(({ el, onClick, onKeydown }) => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKeydown);
      el.style.cursor = "";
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
<!--        <i v-if="project.category?.description" class="fa-solid fa-circle-info" :title="project.category.description"></i>-->
<!--        <i class="fa-solid fa-circle-info" :aria-description="project.category.description" :aria-label="project.category.description">{{project.category.description}}</i>-->

        <i class="fa-solid fa-circle-info"
           :title="project?.category?.description || 'No description'"
           tabindex="0"
           aria-label="Category info"></i>
      </p>
    </div>

    <Carousel v-if="project.images && project.images.length > 0" :project="project" />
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

    <DonationButtons
        buymeacoffee=""
        :kofi="donationLinks.kofi"
         kofiMode="auto"
        :paypal="donationLinks.paypal"
        :revolut="donationLinks.revolut"
        :isAdmin="isAdmin"
        :hideForAdmin="false"
        :delay="0"
        text="Enjoy this project? Small donations keep the work going — any support is appreciated!"
    />

  </section>

  <section v-if="loading || loadError || !project">
    <p v-if="loading">Loading…</p>
    <p v-if="loadError">{{ loadError }}</p>
    <div v-if="!project">
      <router-link class="back-button" to="/projects">Check other project</router-link>
    </div>

  </section>



  <Lightbox
      :images="lightboxImages"
      v-model="lightboxOpen"
      :startIndex="lightboxIndex"
  />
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
.back-button:hover { transform: translateY(-1px); }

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
.project-image:hover { transform: scale(1.02); }

@media (max-width: 640px) {
  .description { font-size: 1rem; }
  .project-detail { margin: 3rem 1rem; padding: 1.5rem; }
}
</style>
