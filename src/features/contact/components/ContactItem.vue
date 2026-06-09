<script setup>
defineProps({
  icon: { type: String, default: "" },
  text: { type: String, default: "" },
});
</script>
<template>
  <div class="contact-item">
    <!-- You can either inline the SVG or render via a slot/child component -->
    <slot name="icon">{{ icon }}</slot>
    <span>{{ text }}</span>
  </div>
</template>
<style scoped>
.contact-item {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.contact-item svg {
  color: var(--primary-color);
}
</style>
