<script setup>
const props = defineProps({
  projectId: { type: Number, required: true },
  projectTitle: { type: String, default: "" },
});

const projectUrl = `${window.location.origin}/projects/${props.projectId}`;
const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(projectUrl)}`;
const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(projectUrl)}`;
</script>

<template>
  <div class="social-actions">
    <a
      class="share-btn share-btn--facebook"
      :href="facebookShareUrl"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share on Facebook"
    >
      <i class="fa-brands fa-facebook-f" />
      Share
    </a>

    <a
      class="share-btn share-btn--linkedin"
      :href="linkedInShareUrl"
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
  gap: 0.75rem;
  margin-top: 0.875rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.share-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  flex: 1;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.2s ease-in-out;
}

.share-btn i {
  font-size: 0.85rem;
}

.share-btn--facebook {
  background-color: #1877f2;
}

.share-btn--linkedin {
  background-color: #0a66c2;
}

.share-btn:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.share-btn:focus-visible {
  outline: 2px solid var(--primary-color, #0d6efd);
  outline-offset: 2px;
}
</style>
