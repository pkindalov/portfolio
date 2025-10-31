<script setup>

import Hero from "@/components/sections/beyond-code/Hero.vue";
import Hobbies from "@/components/sections/beyond-code/Hobbies.vue";
import Cta from "@/components/sections/beyond-code/Cta.vue";
</script>

<template>
  <Hero/>
  <Hobbies />
  <Cta />
</template>

<style scoped>
:root {
  --primary-color: #0ea5e9;
  --primary-dark: #0284c7;
  --text-dark: #111827;
  --text-light: #6b7280;
  --bg-color: #fafafa;
  --card-bg: #ffffff;
  --border-color: #e5e7eb;
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
  0 2px 4px -1px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
  0 4px 6px -2px rgba(0, 0, 0, 0.05);
  --border-radius: 0.5rem;
  --transition: all 0.3s ease;
  --container-width: 1200px;
  --code-font: "Fira Code", monospace;
}


* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: Inter, sans-serif;
  color: var(--text-dark);
  background-color: var(--bg-color);
  line-height: 1.5;
  background-image: radial-gradient(
      farthest-corner at 0% 0%,
      #0ea5e908,
      #fff0 70%
  );
  background-attachment: fixed;
}

h1,
h2,
h3,
h4 {
  font-family: Playfair Display, serif;
  line-height: 1.2;
}

a {
  text-decoration: none;
  color: inherit;
}

img {
  max-width: 100%;
}

.container {
  width: 100%;
  max-width: var(--container-width);
  margin: 0 auto;
  padding: 0 1.5rem;
}

section {
  padding: 5rem 0;
}


.section-title {
  font-size: 2rem;
  margin-bottom: 2.5rem;
  position: relative;
  display: inline-block;
}

.section-title:after {
  content: "";
  position: absolute;
  height: 3px;
  width: 60px;
  background-color: var(--primary-color);
  bottom: -8px;
  left: 0;
  border-radius: 3px;
}

.primary-button {
  background-color: var(--primary-color);
  color: #fff;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: var(--border-radius);
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: var(--transition);
}

.primary-button:hover {
  background-color: var(--primary-dark);
  transform: translateY(-2px);
}

.outline-button {
  background-color: transparent;
  color: var(--text-dark);
  border: 2px solid var(--border-color);
  padding: 0.75rem 1.5rem;
  border-radius: var(--border-radius);
  font-weight: 500;
  cursor: pointer;
  transition: var(--transition);
}

.outline-button:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  transform: translateY(-2px);
}

.hero-section {
  background: linear-gradient(135deg, #dbeafe, #e0e7ff);
  padding: 5rem 0;
}

.hero-content {
  text-align: center;
  max-width: 64rem;
  margin: 0 auto;
}

.hero-icon {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.hero-icon i {
  background-color: #fff;
  padding: 1rem;
  border-radius: 50%;
  box-shadow: var(--shadow-lg);
  color: var(--primary-color);
  width: 4rem;
  height: 4rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-content .section-title {
  font-size: 3rem;
  font-weight: 700;
  color: var(--text-dark);
  margin-bottom: 1.5rem;
}

.hero-description {
  font-size: 1.25rem;
  color: var(--text-light);
  line-height: 1.75;
  margin-bottom: 2rem;
}

.hero-badges {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
  font-size: 0.875rem;
  color: var(--text-light);
}

.hero-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hero-badge i {
  width: 1rem;
  height: 1rem;
}


</style>