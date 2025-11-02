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
        <span v-for="(t, i) in tags" :key="i" class="tag">{{ t }}</span>
      </div>

      <div class="achievements" v-if="$slots.achievements || (achievements && achievements.length)">
        <div class="achievements-header">
          <i class="fas fa-trophy"></i>
          <span>Recent Achievements</span>
        </div>

        <slot name="achievements">
          <div v-for="(a, i) in achievements" :key="i" class="achievement-item">
            <span class="achievement-title">{{ a.title }}</span>
            <span class="achievement-date" v-if="a.date">({{ a.date }})</span>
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

