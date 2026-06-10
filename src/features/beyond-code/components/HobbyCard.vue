<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  imgSrc: { type: String, required: true },
  imgAlt: { type: String, default: '' },
  skill: { type: String, default: '' },
  startedYear: { type: [String, Number], default: '' },
  description: { type: String, default: '' },
  tags: { type: Array, default: () => [] },
  achievements: { type: Array, default: () => [] }, // [{ title, date, detail? }]
  galleryCount: { type: Number, default: 0 },
  externalLinks: { type: Array, default: () => [] } // [{ label, href, external }]
})

const emit = defineEmits(['open-gallery'])

const selectedAchievement = ref(null)
const selectedImage = ref(null)

const handleOpenGallery = function () {
  emit('open-gallery');
};

const openAchievementDetail = function (achievement) {
  if (!achievement.detail) return;
  selectedAchievement.value = achievement;
  document.body.classList.add('no-scroll');
};

const closeAchievementModal = function () {
  selectedAchievement.value = null;
  document.body.classList.remove('no-scroll');
};

const openLightbox = function (img) {
  selectedImage.value = img;
};

const closeLightbox = function () {
  selectedImage.value = null;
};

const handleKeydown = function (e) {
  if (e.key !== 'Escape') return;
  if (selectedImage.value) closeLightbox();
  if (selectedAchievement.value) closeAchievementModal();
};

onMounted(() => document.addEventListener('keydown', handleKeydown));
onUnmounted(() => document.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <div class="hobby-card">
    <div class="card-image">
      <img :src="imgSrc" :alt="imgAlt" />
      <div class="skill-badge" v-if="skill">{{ skill }}</div>
    </div>

    <div class="card-content">
      <div class="card-header">
        <h3 class="card-title">{{ title }}</h3>
        <div class="card-meta" v-if="startedYear">
          <i class="fas fa-calendar-alt" aria-hidden="true"></i>
          <span>Started in {{ startedYear }}</span>
        </div>
      </div>

      <p class="card-description" v-if="description">{{ description }}</p>

      <div class="card-tags" v-if="tags && tags.length">
        <span v-for="tag in tags" :key="tag" class="tag">{{ tag }}</span>
      </div>

      <slot name="showcase" />

      <div class="achievements" v-if="$slots.achievements || (achievements && achievements.length)">
        <div class="achievements-header">
          <i class="fas fa-trophy" aria-hidden="true"></i>
          <span>Recent Achievements</span>
        </div>

        <slot name="achievements">
          <div
            v-for="achievement in achievements"
            :key="achievement.title"
            class="achievement-item"
            :class="{ 'achievement-item--clickable': achievement.detail }"
            :role="achievement.detail ? 'button' : undefined"
            :tabindex="achievement.detail ? '0' : undefined"
            @click="openAchievementDetail(achievement)"
            @keydown.enter.space.prevent="openAchievementDetail(achievement)"
          >
            <span class="achievement-title">{{ achievement.title }}</span>
            <span class="achievement-date" v-if="achievement.date">({{ achievement.date }})</span>
            <i v-if="achievement.detail" class="fas fa-chevron-right achievement-arrow" aria-hidden="true"></i>
          </div>
        </slot>
      </div>

      <div class="card-actions">
        <slot name="actions">
          <button
              v-if="galleryCount"
              class="gallery-btn"
              @click="handleOpenGallery"
              type="button"
          >
            <i class="fas fa-images" aria-hidden="true"></i>
            Gallery ({{ galleryCount }})
          </button>

          <a
              v-for="link in externalLinks"
              :key="link.href"
              :href="link.href"
              class="external-link"
              :target="link.external ? '_blank' : null"
              rel="noreferrer"
          >
            <i class="fas fa-external-link-alt" aria-hidden="true"></i>
            {{ link.label }}
          </a>
        </slot>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <div
      v-if="selectedImage"
      class="lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Full image view"
      @click.self="closeLightbox"
    >
      <button class="lightbox-close" @click="closeLightbox" aria-label="Close image">&times;</button>
      <img :src="selectedImage.src" :alt="selectedImage.alt" class="lightbox-img" />
    </div>

    <div
      v-if="selectedAchievement"
      class="achievement-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="selectedAchievement.title"
      @click.self="closeAchievementModal"
    >
      <div class="achievement-modal">
        <div class="achievement-modal-header">
          <div class="achievement-modal-title-group">
            <h3>{{ selectedAchievement.title }}</h3>
            <span v-if="selectedAchievement.date" class="achievement-modal-date">{{ selectedAchievement.date }}</span>
          </div>
          <button class="achievement-modal-close" @click="closeAchievementModal" aria-label="Close modal">&times;</button>
        </div>

        <div class="achievement-modal-body">
          <div v-if="selectedAchievement.detail.images?.length" class="achievement-modal-images">
            <img
              v-for="img in selectedAchievement.detail.images"
              :key="img.src"
              :src="img.src"
              :alt="img.alt"
              class="achievement-modal-img"
              @click="openLightbox(img)"
            />
          </div>

          <video
            v-if="selectedAchievement.detail.videoUrl"
            :src="selectedAchievement.detail.videoUrl"
            controls
            preload="metadata"
            playsinline
            class="achievement-modal-video"
          ></video>

          <div v-if="selectedAchievement.detail.links?.length" class="achievement-modal-links">
            <a
              v-for="link in selectedAchievement.detail.links"
              :key="link.href"
              :href="link.href"
              class="achievement-modal-link"
              :target="link.external ? '_blank' : null"
              rel="noreferrer"
            >
              <i class="fas fa-external-link-alt" aria-hidden="true"></i>
              {{ link.label }}
            </a>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.hobby-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  overflow: hidden;
  transition: var(--transition);
  box-shadow: var(--shadow-sm);
}

.hobby-card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-4px);
}

.card-image {
  position: relative;
  overflow: hidden;
}

.card-image img {
  width: 100%;
  height: 12rem;
  -o-object-fit: cover;
  object-fit: cover;
  transition: var(--transition);
}

.hobby-card:hover .card-image img {
  transform: scale(1.05);
}

.skill-badge {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background-color: rgba(255, 255, 255, 0.9);
  color: var(--text-light);
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.card-content {
  padding: 1.5rem;
}

.card-header {
  margin-bottom: 1rem;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-dark);
  margin-bottom: 0.5rem;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-light);
  margin-bottom: 0.75rem;
}

.card-meta i {
  width: 1rem;
  height: 1rem;
}

.card-description {
  color: var(--text-light);
  line-height: 1.75;
  margin-bottom: 1rem;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.tag {
  background-color: transparent;
  color: var(--text-dark);
  border: 1px solid var(--border-color);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
}

.achievements {
  margin-bottom: 1rem;
}

.achievements-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-light);
  margin-bottom: 0.5rem;
  margin-top: 2rem;
}

.achievements-header i {
  width: 1rem;
  height: 1rem;
  color: var(--color-warning, #d97706);
}

.achievement-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.875rem;
  color: var(--text-light);
  margin-bottom: 0.25rem;
  border-radius: 0.25rem;
  padding: 0.2rem 0.25rem;
  transition: var(--transition);
}

.achievement-item--clickable {
  cursor: pointer;
}

.achievement-item--clickable:hover {
  background-color: var(--border-color);
  color: var(--primary-color);
}

.achievement-item--clickable:hover .achievement-arrow {
  transform: translateX(3px);
}

.achievement-title {
  font-weight: 500;
}

.achievement-date {
  color: var(--text-light);
  margin-left: 0.25rem;
}

.achievement-arrow {
  font-size: 0.65rem;
  margin-left: auto;
  color: var(--text-light);
  transition: transform 0.2s ease;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.5rem;
  flex-wrap: wrap;
}

/* Achievement detail modal */
.achievement-overlay {
  position: fixed;
  inset: 0;
  z-index: 1100;
  background-color: #00000080;
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.achievement-modal {
  background: var(--card-bg);
  border-radius: var(--border-radius);
  width: 100%;
  max-width: 36rem;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}

.achievement-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  background: var(--card-bg);
  z-index: 1;
}

.achievement-modal-title-group h3 {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-dark);
  margin-bottom: 0.25rem;
}

.achievement-modal-date {
  font-size: 0.8rem;
  color: var(--text-light);
}

.achievement-modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--text-light);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  line-height: 1;
  transition: var(--transition);
  flex-shrink: 0;
}

.achievement-modal-close:hover {
  background-color: var(--border-color);
  color: var(--text-dark);
}

.achievement-modal-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.achievement-modal-images {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.achievement-modal-img {
  width: 100%;
  border-radius: var(--border-radius);
  object-fit: cover;
  cursor: zoom-in;
}

.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background-color: #000000cc;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-out;
}

.lightbox-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: rgba(0, 0, 0, 0.5);
  border: none;
  color: #fff;
  font-size: 1.5rem;
  line-height: 1;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
  z-index: 1;
}

.lightbox-close:hover {
  background: rgba(0, 0, 0, 0.75);
}

.lightbox-close:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.lightbox-img {
  max-width: 95vw;
  max-height: 95vh;
  object-fit: contain;
  border-radius: var(--border-radius);
  box-shadow: 0 0 40px #00000066;
}

.achievement-modal-video {
  width: 100%;
  max-height: 60vh;
  border-radius: var(--border-radius);
  background: #000;
  display: block;
}

.achievement-modal-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.achievement-modal-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-dark);
  text-decoration: none;
  transition: var(--transition);
}

.achievement-modal-link:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}
</style>
