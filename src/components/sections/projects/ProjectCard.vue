<script setup>
import { ref, computed } from "vue";
import Tag from "@/components/ui/Tag.vue";
import projectDefaultImg from "@/assets/images/projects_default.jpg";

const props = defineProps({
  id: Number,
  img: {
    type: String,
    default: projectDefaultImg
  },
  alt: String,
  title: String,
  tags: {
    type: Array,
    default: () => []
  },
  description: {
    type: String,
    default: ""
  },
});

// toggle state for expanded preview
const isExpanded = ref(false);

// how many characters to show in preview (adjustable)
const PREVIEW_LIMIT = 220;

// extract plain text from the HTML description
const plainText = computed(() => {
  try {
    const el = document.createElement("div");
    el.innerHTML = props.description || "";
    // textContent preserves spacing but strips tags
    return (el.textContent || el.innerText || "").trim();
  } catch (e) {
    return String(props.description || "").replace(/<\/?[^>]+(>|$)/g, "").trim();
  }
});

// whether we need truncation
const needsTruncate = computed(() => plainText.value.length > PREVIEW_LIMIT);

// truncated preview: cut at nearest word boundary
const truncatedText = computed(() => {
  if (!needsTruncate.value) return plainText.value;
  const cut = plainText.value.slice(0, PREVIEW_LIMIT);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut) + "...";
});

// Toggle function (called from button). We stop propagation in the template.
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value;
};
</script>

<template>
  <article class="project-card">
    <!-- top area (no longer a router-link) -->
    <div class="project-image">
      <img :src="props.img" :alt="props.alt || props.title" />
    </div>

    <div class="project-content-top">
      <div class="project-tags">
        <Tag
            v-for="tag in props.tags || []"
            :key="tag"
            :to="{ path: '/projects', query: { page: 1, tag } }"
        >
          {{ tag }}
        </Tag>

      </div>
      <h3 class="project-title">{{ props.title }}</h3>
    </div>

    <!-- description + action buttons -->
    <div class="project-content">
      <div class="project-description">
        <template v-if="isExpanded">
          <!-- expanded: render original rich HTML -->
          <div v-html="props.description"></div>
        </template>
        <template v-else>
          <!-- collapsed: show plain truncated text to avoid broken HTML -->
          <p class="preview-text" v-text="truncatedText"></p>
        </template>
      </div>

      <div class="actions">
        <!-- Read more / Show less (only when truncation is needed) -->
        <button
            v-if="needsTruncate"
            class="read-more-btn"
            @click.stop.prevent="toggleExpand"
            :aria-expanded="isExpanded"
        >
          {{ isExpanded ? "Show less" : "Read more" }}
        </button>

        <!-- View project button (navigates to detail page) -->
        <router-link
            :to="`/projects/${props.id}`"
            class="action-btn view-btn"
            role="button"
        >
          View project
        </router-link>
      </div>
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
  height: 200px;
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
.actions {
  margin-top: 0.75rem;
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
.read-more-btn:focus {
  outline: 2px solid rgba(0,0,0,0.12);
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

.view-btn:focus {
  outline: 2px solid rgba(0,0,0,0.12);
  outline-offset: 2px;
}
</style>
