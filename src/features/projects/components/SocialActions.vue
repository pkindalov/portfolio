<script setup>
import { ref, onMounted } from "vue";

const props = defineProps({
  projectId: { type: Number, required: true },
  projectTitle: { type: String, default: "" },
});

const container = ref(null);
const projectUrl = `${window.location.origin}/projects/${props.projectId}`;
const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(projectUrl)}`;

onMounted(() => {
  if (window.FB) {
    window.FB.XFBML.parse(container.value);
  }
  // When FB SDK hasn't loaded yet it will auto-parse XFBML (xfbml=1 in index.html),
  // but if we navigate to this page *after* the SDK already loaded we must parse manually.
  // The window.FB check above handles that case — no additional hook needed.
});
</script>

<template>
  <div ref="container" class="social-actions">
    <!-- Facebook Like -->
    <div
      class="fb-like"
      :data-href="projectUrl"
      data-layout="button_count"
      data-action="like"
      data-size="small"
      data-share="false"
      data-colorscheme="light"
    />

    <!-- Facebook Share -->
    <div
      class="fb-share-button"
      :data-href="projectUrl"
      data-layout="button_count"
      data-size="small"
    />

    <!-- LinkedIn Share -->
    <a
      class="linkedin-share-btn"
      :href="linkedInUrl"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share on LinkedIn"
    >
      <i class="fa-brands fa-linkedin-in" />
      Share
    </a>
  </div>
</template>

<style scoped>
.social-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 0.875rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.social-actions :deep(iframe),
.social-actions :deep(span) {
  vertical-align: middle !important;
}

.linkedin-share-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0 0.65rem;
  height: 20px;
  border-radius: 2px;
  background: #0a66c2;
  color: #fff;
  font-size: 0.72rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: filter 0.15s ease, transform 0.15s ease;
}

.linkedin-share-btn:hover {
  filter: brightness(1.12);
  transform: translateY(-1px);
}

.linkedin-share-btn:focus-visible {
  outline: 2px solid #0a66c2;
  outline-offset: 2px;
}

.linkedin-share-btn i {
  font-size: 0.7rem;
}
</style>
