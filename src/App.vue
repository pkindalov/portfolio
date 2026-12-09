<script setup>
import TheNavigation from "@/shared/components/layout/TheNavigation.vue";
import TheFooter from "@/shared/components/layout/TheFooter.vue";
</script>

<template>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <TheNavigation />
  <main id="main-content">
    <router-view />
  </main>
  <TheFooter />
</template>

<style scoped>
.skip-link {
  position: absolute;
  top: -100%;
  left: 1rem;
  padding: 0.5rem 1rem;
  background: var(--primary-color);
  color: #fff;
  border-radius: var(--border-radius);
  font-weight: 600;
  z-index: 9999;
  transition: top 0.2s;
}

.skip-link:focus {
  top: 1rem;
}
</style>
