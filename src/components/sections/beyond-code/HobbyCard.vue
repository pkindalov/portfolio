<script setup>

const props = defineProps({
  title: { type: String, required: true },
  imgSrc: { type: String, required: true },
  imgAlt: { type: String, default: '' },
  skill: { type: String, default: '' },
  startedYear: { type: [String, Number], default: '' },
  description: { type: String, default: '' },
  tags: { type: Array, default: () => [] },
  achievements: { type: Array, default: () => [] }, // [{ title, date }]
  galleryCount: { type: Number, default: 0 },
  externalLinks: { type: Array, default: () => [] } // [{ label, href, external }]
})

const emit = defineEmits(['open-gallery'])

function handleOpenGallery() {
  emit('open-gallery')
}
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
          <i class="fas fa-calendar-alt"></i>
          <span>Started in {{ startedYear }}</span>
        </div>
      </div>

      <p class="card-description" v-if="description">{{ description }}</p>

      <div class="card-tags" v-if="tags && tags.length">
        <span v-for="(tag, index) in tags" :key="index" class="tag">{{ tag }}</span>
      </div>

      <div class="achievements" v-if="$slots.achievements || (achievements && achievements.length)">
        <div class="achievements-header">
          <i class="fas fa-trophy"></i>
          <span>Recent Achievements</span>
        </div>

        <slot name="achievements">
          <div v-for="(achievement, index) in achievements" :key="index" class="achievement-item">
            <span class="achievement-title">{{ achievement.title }}</span>
            <span class="achievement-date" v-if="achievement.date">({{ achievement.date }})</span>
          </div>
        </slot>
      </div>

      <!-- actions: fully customizable via slot; fallback uses galleryCount + externalLinks -->
      <div class="card-actions">
        <slot name="actions">
          <button
              v-if="galleryCount"
              class="gallery-btn"
              @click="handleOpenGallery"
              type="button"
          >
            <i class="fas fa-images"></i>
            Gallery ({{ galleryCount }})
          </button>

          <a
              v-for="(link, idx) in externalLinks"
              :key="idx"
              :href="link.href"
              class="external-link"
              :target="link.external ? '_blank' : null"
              rel="noreferrer"
          >
            <i class="fas fa-external-link-alt"></i>
            {{ link.label }}
          </a>
        </slot>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hobby-card {
  background-color: #fff;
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
  background-color: #ffffffe6;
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
  color: #d97706;
}

.achievement-item {
  font-size: 0.875rem;
  color: var(--text-light);
  margin-bottom: 0.25rem;
}

.achievement-title {
  font-weight: 500;
}

.achievement-date {
  color: var(--text-light);
  margin-left: 0.5rem;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.5rem;
  flex-wrap: wrap;
}

</style>