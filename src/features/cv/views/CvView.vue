<script setup>
import { ref, computed } from 'vue';
import { RouterLink } from 'vue-router';
import CvTimeline from '../components/CvTimeline.vue';
import CvDetailPanel from '../components/CvDetailPanel.vue';
import { cvEntries, skillGroups } from '../data/cvData.js';

const cvPageUrl = encodeURIComponent(window.location.href);

const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${cvPageUrl}`;
const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${cvPageUrl}`;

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
          <div class="cv-header-actions">
            <a
              :href="linkedInShareUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="share-icon-btn"
              aria-label="Share on LinkedIn"
              title="Share on LinkedIn"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57A1.46 1.46 0 0 1 14.38 12.11A1.46 1.46 0 0 1 15.84 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
              </svg>
            </a>
            <a
              :href="facebookShareUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="share-icon-btn"
              aria-label="Share on Facebook"
              title="Share on Facebook"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.04C6.5 2.04 2 6.53 2 12.06C2 17.06 5.66 21.21 10.44 21.96V14.96H7.9V12.06H10.44V9.85C10.44 7.34 11.93 5.96 14.22 5.96C15.31 5.96 16.45 6.15 16.45 6.15V8.62H15.19C13.95 8.62 13.56 9.39 13.56 10.18V12.06H16.34L15.89 14.96H13.56V21.96A10 10 0 0 0 22 12.06C22 6.53 17.5 2.04 12 2.04Z" />
              </svg>
            </a>
            <a
              href="/resources/PanayotKindalovResumeActual2025.pdf"
              download
              class="primary-button cv-download-btn"
              aria-label="Download resume as PDF"
            >
              Download Resume
            </a>
          </div>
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

.cv-header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.share-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  color: var(--text-light);
  text-decoration: none;
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
}

.share-icon-btn svg {
  width: 1.1rem;
  height: 1.1rem;
}

.share-icon-btn:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  background-color: rgba(14, 165, 233, 0.06);
}

.cv-download-btn {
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
