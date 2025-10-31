<script setup>

import Hero from "@/components/sections/beyond-code/Hero.vue";
import Hobbies from "@/components/sections/beyond-code/Hobbies.vue";
import Cta from "@/components/sections/beyond-code/Cta.vue";
</script>

<template>
  <Hero/>
  <Hobbies />
  <Cta />
  <div id="gallery-modal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3 id="modal-title">Gallery</h3>
        <button class="modal-close">&times;</button>
      </div>
      <div class="modal-body">
        <div id="gallery-grid" class="gallery-grid"></div>
      </div>
    </div>
  </div>
  <div id="image-modal" class="modal">
    <div class="modal-content image-modal-content">
      <button class="modal-close">&times;</button>
      <img id="modal-image" src="" alt="Gallery image" />
    </div>
  </div>
  <div id="deviantart-modal" class="modal"></div>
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


.modal {
  display: none;
  position: fixed;
  z-index: 1000;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-color: #00000080;
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.modal-content {
  background-color: #fff;
  margin: 5% auto;
  padding: 0;
  border-radius: var(--border-radius);
  width: 90%;
  max-width: 64rem;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid var(--border-color);
}

.modal-header h3 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-dark);
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--text-light);
  padding: 0.5rem;
  border-radius: 0.25rem;
  transition: var(--transition);
}

.modal-close:hover {
  background-color: #f3f4f6;
  color: var(--text-dark);
}

.modal-body {
  padding: 1.5rem;
  max-height: 60vh;
  overflow-y: auto;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.gallery-item {
  cursor: pointer;
  border-radius: var(--border-radius);
  overflow: hidden;
  transition: var(--transition);
}

.gallery-item:hover {
  transform: scale(1.02);
  box-shadow: var(--shadow-md);
}

.gallery-item img {
  width: 100%;
  height: 8rem;
  -o-object-fit: cover;
  object-fit: cover;
}

.image-modal-content {
  max-width: 48rem;
  padding: 1rem;
}

.image-modal-content .modal-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background-color: #00000080;
  color: #fff;
  border-radius: 50%;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-modal-content img {
  width: 100%;
  height: auto;
  border-radius: var(--border-radius);
}

.loading-spinner {
  text-align: center;
  padding: 2rem;
}

.spinner {
  border: 3px solid #f3f3f3;
  border-top: 3px solid var(--primary-color);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

.error-message {
  text-align: center;
  padding: 2rem;
  color: var(--text-light);
}

.deviantart-item {
  position: relative;
  cursor: pointer;
  border-radius: var(--border-radius);
  overflow: hidden;
  transition: var(--transition);
  background: #fff;
  box-shadow: var(--shadow-sm);
}

.deviantart-item:hover {
  transform: scale(1.02);
  box-shadow: var(--shadow-md);
}

.deviantart-item img {
  width: 100%;
  height: 12rem;
  -o-object-fit: cover;
  object-fit: cover;
}

.deviantart-item .artwork-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, #000c);
  color: #fff;
  padding: 1rem;
  transform: translateY(100%);
  transition: var(--transition);
}

.deviantart-item:hover .artwork-info {
  transform: translateY(0);
}

.deviantart-item .artwork-title {
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
  line-height: 1.2;
}

.deviantart-item .artwork-date {
  font-size: 0.75rem;
  opacity: 0.8;
}

</style>