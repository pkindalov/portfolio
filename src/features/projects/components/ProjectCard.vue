<script setup>
import { ref, computed } from "vue";
import DOMPurify from "dompurify";
import BaseTag from "@/shared/components/ui/BaseTag.vue";
import projectDefaultImg from "@/assets/images/projects_default.webp";
import SocialActions from "./SocialActions.vue";

const props = defineProps({
  id: { type: Number, default: null },
  img: { type: String, default: projectDefaultImg },
  alt: { type: String, default: "" },
  title: { type: String, default: "" },
  tags: { type: Array, default: () => [] },
  description: { type: String, default: "" },
});

const isExpanded = ref(false);
const PREVIEW_LIMIT = 220;

// extract plain text from the HTML description
const plainText = computed(() => {
  try {
    const el = document.createElement("div");
    el.innerHTML = props.description || "";
    // textContent preserves spacing but strips tags
    return (el.textContent || el.innerText || "").trim();
  } catch {
    return String(props.description || "").replace(/<\/?[^>]+(>|$)/g, "").trim();
  }
});

const needsTruncate = computed(() => plainText.value.length > PREVIEW_LIMIT);

// truncated preview: cut at nearest word boundary
const truncatedText = computed(() => {
  if (!needsTruncate.value) return plainText.value;
  const cut = plainText.value.slice(0, PREVIEW_LIMIT);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut) + "...";
});

</script>

<template>
  <article class="project-card">
    <div class="project-image">
      <img :src="props.img" :alt="props.alt || props.title" loading="lazy" />
    </div>

    <div class="project-content-top">
      <div class="project-tags">
        <BaseTag
            v-for="tag in props.tags || []"
            :key="tag"
            :to="{ path: '/projects', query: { page: 1, tag } }"
        >
          {{ tag }}
        </BaseTag>

      </div>
      <h3 class="project-title">{{ props.title }}</h3>
    </div>

    <div class="project-content">
      <div class="project-description">
        <template v-if="isExpanded">
          <div v-html="DOMPurify.sanitize(props.description)"></div>
        </template>
        <template v-else>
          <p class="preview-text" v-text="truncatedText"></p>
        </template>
      </div>

      <div class="actions">
        <!-- View project button (navigates to detail page) -->
        <router-link
            :to="`/projects/${props.id}`"
            class="action-btn view-btn"
            :aria-label="`Read more about ${props.title}`"
        >
          Read More
        </router-link>
      </div>

      <SocialActions :project-id="props.id" :project-title="props.title" />
    </div>
  </article>
</template>

<style scoped>
.project-card {
  background-color: var(--card-bg);
  border-radius: var(--border-radius);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
  display: flex;
  flex-direction: column;
}

.project-card:hover {
  transform: translateY(-6px);
  box-shadow: var(--shadow-lg);
}

.project-image {
  height: 12.5rem;
  overflow: hidden;
}

.project-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .5s ease;
}

.project-card:hover .project-image img {
  transform: scale(1.05);
}

/* content */
.project-content-top {
  padding: 1.5rem;
  border-bottom: 1px solid rgba(0,0,0,0.04);
}

.project-content {
  padding: 1rem 1.5rem 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}


.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.project-title {
  margin: 0;
  margin-bottom: 0.75rem;
  font-size: 1.25rem;
}

/* description */
.project-description {
  color: var(--text-light);
  margin-bottom: 0.5rem;
  font-size: 0.95rem;
  line-height: 1.5;
}

.preview-text {
  margin: 0;
  /* keep single paragraph preview compact */
  max-height: 6.5em; /* rough cap for 4-5 lines */
  overflow: hidden;
}

/* actions (read more + view project) */
/* margin-top: auto pins the action rows to the card bottom so buttons align across cards */
.actions {
  margin-top: auto;
  padding-top: 0.75rem;
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

/* read more button (text-like) */
.read-more-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  font: inherit;
  color: var(--primary-color);
  text-decoration: underline;
}
.read-more-btn:hover {
  color: var(--primary-dark, var(--primary-color));
  text-decoration-thickness: 2px;
}
.read-more-btn:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

/* view project button (styled) */
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  font-size: 0.95rem;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid rgba(0,0,0,0.08);
  background: transparent;
  color: inherit;
  transition: background .15s ease, transform .08s ease;
}

.view-btn {
  background-color: var(--primary-color, #0d6efd);
  color: #fff;
  border: 1px solid rgba(0,0,0,0.06);
}

.view-btn:hover {
  transform: translateY(-1px);
  filter: brightness(.98);
}

.view-btn:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
</style>
