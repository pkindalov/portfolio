<template>
  <Navigation />
  <router-view />
  <Footer />
</template>

<script setup>
import Navigation from "@/components/navigation/Navigation.vue";
import Footer from "@/components/sections/footer/Footer.vue";
</script>
<style scoped></style>
