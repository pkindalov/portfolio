<script setup>
const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

import { onBeforeUnmount, onMounted, ref } from "vue";

const currentImageIndex = ref(0);
const isModalOpen = ref(false);

function nextImage() {
  if (!props.data.images) return;
  currentImageIndex.value = (currentImageIndex.value + 1) % props.data.images.length;
}

function prevImage() {
  if (!props.data.images) return;
  currentImageIndex.value =
    (currentImageIndex.value - 1 + props.data.images.length) % props.data.images.length;
}

function handleKeydown(e) {
  if (e.key === "ArrowRight") nextImage();
  if (e.key === "ArrowLeft") prevImage();
  if (e.key === "Escape" && isModalOpen.value) closeModal();
}

function openModal() {
  isModalOpen.value = true;
}

function closeModal() {
  isModalOpen.value = false;
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <div class="carousel">
    <button class="nav-button left" @click="prevImage">‹</button>

    <div class="image-container">
      <img
        :src="props.data.images[currentImageIndex]"
        :alt="props.data.alt"
        class="project-image"
        @click="openModal"
      />
    </div>

    <button class="nav-button right" @click="nextImage">›</button>
  </div>

  <div class="dots">
    <span
      v-for="(_, index) in props.data.images"
      :key="index"
      :class="{ active: index === currentImageIndex }"
      @click="currentImageIndex = index"
    ></span>
  </div>

  <div v-if="isModalOpen" class="modal" @click.self="closeModal">
    <span class="close" @click="closeModal">&times;</span>
    <img
      class="modal-content"
      :src="props.data.images[currentImageIndex]"
      :alt="props.data.alt"
    />
  </div>
</template>

<style scoped>
.carousel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-container {
  width: 100%;
  max-width: 700px;
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
}

.project-image {
  width: 100%;
  height: 400px;
  object-fit: cover;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.project-image:hover {
  transform: scale(1.02);
}

.nav-button {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.8);
  border: none;
  font-size: 2rem;
  cursor: pointer;
  padding: 0.4rem 0.8rem;
  border-radius: 50%;
  transition: background 0.2s;
}

.nav-button:hover {
  background: rgba(255, 255, 255, 1);
}

.left {
  left: 10px;
}

.right {
  right: 10px;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
  margin: 0.8rem 0;
}

.dots span {
  width: 10px;
  height: 10px;
  background: #ddd;
  border-radius: 50%;
  cursor: pointer;
}

.dots span.active {
  background: #555;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-content {
  max-width: 90%;
  max-height: 90%;
  border-radius: 8px;
}

.close {
  position: absolute;
  top: 20px;
  right: 30px;
  color: white;
  font-size: 2rem;
  font-weight: bold;
  cursor: pointer;
}
</style>
