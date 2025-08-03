<script setup>
defineProps({
  href: String,
  ariaLabel: String,
  icon: String,
});
</script>

<template>
  <a :href="href" class="social-link" :aria-label="ariaLabel" target="_blank">
    <slot name="icon">{{ icon }}</slot>
  </a>
</template>

<style scoped>
.social-link {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: rgba(14, 165, 233, 0.1);
  color: var(--primary-color);
  transition: var(--transition);
}

.social-link:hover {
  background-color: var(--primary-color);
  color: white;
  transform: translateY(-3px);
}
</style>
