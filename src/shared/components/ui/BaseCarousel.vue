<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
});

const images = computed(() =>
  Array.isArray(props.project?.images) ? props.project.images : [],
);
const imagesCount = computed(() => images.value.length);
const altText = computed(
  () => props.project?.alt || props.project?.title || "",
);

const currentImageIndex = ref(0);
const isModalOpen = ref(false);
const isFocused = ref(false);
const isHovered = ref(false);

const currentImageSrc = computed(() => {
  if (imagesCount.value > 0) return images.value[currentImageIndex.value];
  return props.project?.img || "";
});

function nextImage() {
  if (imagesCount.value === 0) return;
  currentImageIndex.value = (currentImageIndex.value + 1) % imagesCount.value;
}
function prevImage() {
  if (imagesCount.value === 0) return;
  currentImageIndex.value =
    (currentImageIndex.value - 1 + imagesCount.value) % imagesCount.value;
}
function goTo(index) {
  if (imagesCount.value === 0) return;
  if (index < 0 || index >= imagesCount.value) return;
  currentImageIndex.value = index;
}

function openModal() {
  if (imagesCount.value === 0) return;
  isModalOpen.value = true;
}
function closeModal() {
  isModalOpen.value = false;
}

function handleKeydown(e) {
  if (!(isModalOpen.value || isFocused.value || isHovered.value)) return;

  if (e.key === "ArrowRight") nextImage();
  else if (e.key === "ArrowLeft") prevImage();
  else if (e.key === "Escape" && isModalOpen.value) closeModal();
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <div class="carousel-wrapper">
    <div
      class="carousel"
      tabindex="0"
      @focus="isFocused = true"
      @blur="isFocused = false"
      @mouseenter="isHovered = true"
      @mouseleave="isHovered = false"
    >
      <button
        class="nav-button left"
        @click="prevImage"
        aria-label="Previous image"
        :disabled="imagesCount === 0"
      >
        ‹
      </button>

      <div class="image-container" v-if="imagesCount > 0">
        <img
          :src="currentImageSrc"
          :alt="altText"
          class="project-image"
          @click="openModal"
        />
      </div>

      <div class="image-container" v-else>
        <img :src="props.project?.img" :alt="altText" class="project-image" />
      </div>

      <button
        class="nav-button right"
        @click="nextImage"
        aria-label="Next image"
        :disabled="imagesCount === 0"
      >
        ›
      </button>
    </div>

    <div class="dots" v-if="imagesCount > 1">
      <button
        v-for="(imgSrc, index) in images"
        :key="imgSrc"
        class="dot-button"
        :class="{ active: index === currentImageIndex }"
        @click="goTo(index)"
        :aria-label="`Go to image ${index + 1}`"
      ></button>
    </div>

    <div
      v-if="isModalOpen"
      class="modal"
      @click.self="closeModal"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <button class="modal-close" @click="closeModal" aria-label="Close">
        ×
      </button>
      <img class="modal-content" :src="currentImageSrc" :alt="altText" />
    </div>
  </div>
</template>

<style scoped>
.carousel-wrapper {
  width: 100%;
}

.carousel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
}

.image-container {
  width: 100%;
  max-width: 100%;
  height: 25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
}

.project-image {
  width: 100%;
  height: 25rem;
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
  background: rgba(255, 255, 255, 0.85);
  border: none;
  font-size: 2rem;
  cursor: pointer;
  padding: 0.4rem 0.8rem;
  border-radius: 50%;
  transition: background 0.2s ease-in-out, transform 0.2s ease-in-out;
  z-index: 10;
}

.nav-button:hover {
  background: rgba(255, 255, 255, 1);
}

.nav-button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.nav-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.left {
  left: 0.625rem;
}

.right {
  right: 0.625rem;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
  margin: 0.8rem 0;
}

.dot-button {
  width: 0.625rem;
  height: 0.625rem;
  background: #ddd;
  border-radius: 50%;
  border: none;
  padding: 0;
  cursor: pointer;
  transition: background 0.2s ease-in-out, transform 0.2s ease-in-out;
}

.dot-button:hover {
  background: #aaa;
  transform: scale(1.2);
}

.dot-button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.dot-button.active {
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
  object-fit: contain;
}

.modal-close {
  position: absolute;
  top: 1.25rem;
  right: 1.875rem;
  color: white;
  font-size: 2rem;
  font-weight: bold;
  cursor: pointer;
  background: transparent;
  border: none;
  transition: opacity 0.2s ease-in-out;
}

.modal-close:hover {
  opacity: 0.75;
}

.modal-close:focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
