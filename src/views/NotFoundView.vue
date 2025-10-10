<script setup>

</script>

<template>
  <section class="notFound">
    <div class="container">
      <div class="notFound-grid">
        <h1>404 — Page not found</h1>
        <p>The page you requested does not exist.</p>
        <router-link to="/">Go back home</router-link>
      </div>
    </div>
  </section>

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