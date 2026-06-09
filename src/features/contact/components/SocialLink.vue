<script setup>
defineProps({
  href: { type: String, default: "" },
  ariaLabel: { type: String, default: "" },
  icon: { type: String, default: "" },
});
</script>

<template>
  <a :href="href" class="social-link" :aria-label="ariaLabel" target="_blank" rel="noopener noreferrer">
    <slot name="icon">{{ icon }}</slot>
  </a>
</template>

<style scoped>
.social-link {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background-color: rgba(14, 165, 233, 0.1);
  color: #0369a1;
  transition: var(--transition);
}

.social-link:hover {
  background-color: var(--primary-color);
  color: white;
  transform: translateY(-3px);
}
.social-link:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
</style>
