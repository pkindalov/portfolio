<script setup>
import {useAuthStore} from "@/features/admin/stores/auth.js";
import {computed} from "vue";
import {useRoute} from "vue-router";
import ProjectDetail from "@/features/projects/components/ProjectDetail.vue";
const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);
const route = useRoute();
const projectIdOrSlug = route.params.id;
</script>

<template>
  <section v-if="!isAdmin" class="notFound">
    <div class="container">
      <div class="notFound-grid">
        <p>Page not found</p>
        <router-link class="back-button" to="/">⬅ Go back home page</router-link>
      </div>
    </div>
  </section>
  <ProjectDetail v-if="isAdmin && projectIdOrSlug"/>
</template>

<style scoped>
.container {
  text-align: center;
  margin: 5rem auto;
}

.notFound {
  height: 50rem;
  background-color: var(--card-bg);
}

.notFound-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

@media (min-width: 768px) {
  .notFound-grid {
    grid-template-columns: repeat(1, 1fr);
  }
}
</style>