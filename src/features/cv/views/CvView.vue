<script setup>
import { ref, computed } from 'vue';
import { RouterLink } from 'vue-router';
import CvTimeline from '../components/CvTimeline.vue';
import CvDetailPanel from '../components/CvDetailPanel.vue';
import { cvEntries, skillGroups } from '../data/cvData.js';

const activeEntryId = ref(cvEntries[0].id);

const activeEntry = computed(function() {
  return cvEntries.find(function(e) { return e.id === activeEntryId.value; });
});
</script>

<template>
  <div class="page-offset">
    <section class="cv-page">
      <div class="container">

        <div class="cv-header">
          <div class="cv-header-text">
            <h1 class="cv-title">Career Timeline</h1>
            <p class="cv-subtitle">My professional journey — click or scroll to explore each chapter.</p>
          </div>
          <a
            href="/resources/PanayotKindalovResumeActual2025.pdf"
            download
            class="primary-button cv-download-btn"
            aria-label="Download resume as PDF"
          >
            Download Resume
          </a>
        </div>

        <div class="skills-section" aria-label="Skills overview">
          <div
            v-for="group in skillGroups"
            :key="group.category"
            class="skill-group"
          >
            <span class="skill-group-label">{{ group.category }}</span>
            <div class="skill-chips">
              <component
                :is="skill.tag ? RouterLink : 'span'"
                v-for="skill in group.items"
                :key="skill.name"
                v-bind="skill.tag ? { to: { name: 'Projects', query: { page: 1, tag: skill.tag } } } : {}"
                class="skill-chip"
                :class="{ 'skill-chip--link': !!skill.tag }"
              >{{ skill.name }}</component>
            </div>
          </div>
        </div>

        <div class="cv-layout">
          <div class="cv-timeline-col">
            <CvTimeline v-model:activeId="activeEntryId" />
          </div>
          <div class="cv-detail-col">
            <CvDetailPanel :entry="activeEntry" />
          </div>
        </div>

      </div>
    </section>
  </div>
</template>

<style scoped>
.page-offset {
  padding-top: 2rem;
}

.cv-page {
  padding-bottom: 5rem;
  min-height: 100vh;
}

/* Header */
.cv-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2.5rem;
  flex-wrap: wrap;
}

.cv-title {
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 700;
  color: var(--text-dark);
  line-height: 1.2;
  margin-bottom: 0.4rem;
}

.cv-subtitle {
  font-size: 1rem;
  color: var(--text-light);
}

.cv-download-btn {
  flex-shrink: 0;
  text-decoration: none;
}

/* Skills */
.skills-section {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-bottom: 3rem;
  padding: 1.25rem 1.5rem;
  background-color: var(--card-bg);
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
}

.skill-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.skill-group-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-light);
  min-width: 4.5rem;
  flex-shrink: 0;
}

.skill-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.skill-chip {
  padding: 0.2rem 0.65rem;
  background-color: var(--bg-color);
  border: 1px solid var(--border-color);
  border-radius: 9999px;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--text-dark);
  text-decoration: none;
}

.skill-chip--link {
  transition: border-color 0.2s ease, color 0.2s ease;
  cursor: pointer;
}

.skill-chip--link:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

/* Dual-panel layout */
.cv-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

/* Mobile: detail card floats at top, timeline scrolls below */
@media (max-width: 767px) {
  .cv-detail-col {
    order: -1;
    position: sticky;
    top: 5rem;
    z-index: 10;
  }
}

@media (min-width: 768px) {
  .cv-layout {
    grid-template-columns: 21rem 1fr;
    gap: 3rem;
    align-items: start;
  }

  .cv-detail-col {
    position: sticky;
    top: 6rem;
  }
}
</style>
