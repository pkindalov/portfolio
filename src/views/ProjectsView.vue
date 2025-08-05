<script setup>
import Navigation from "@/components/navigation/Navigation.vue";
import Projects from "@/components/sections/projects/Projects.vue";
import Footer from "@/components/sections/footer/Footer.vue";
</script>

<template>
  <Navigation />
  <section class="projects-page">
    <div class="container">
      <h1 class="section-title">All Projects</h1>
      <!-- TODO: paginated Projects list later here -->
      <Projects />
    </div>
  </section>
  <Footer />
</template>
