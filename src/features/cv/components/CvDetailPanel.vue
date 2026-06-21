<script setup>
import { RouterLink } from 'vue-router';
import { typeConfig } from '../data/cvData.js';

defineProps({
  entry: {
    type: Object,
    required: true,
  },
});
</script>

<template>
  <Transition name="panel" mode="out-in">
    <article :key="entry.id" class="detail-card">
      <header class="detail-header">
        <span class="type-badge" :class="`badge--${entry.type}`">
          {{ typeConfig[entry.type]?.label }}
        </span>
        <h2 class="detail-title">{{ entry.title }}</h2>
        <div class="detail-meta">
          <span class="meta-org">{{ entry.organization }}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>{{ entry.period }}</span>
          <template v-if="entry.location">
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>{{ entry.location }}</span>
          </template>
        </div>
        <p v-if="entry.summary" class="entry-summary">{{ entry.summary }}</p>
      </header>

      <ul v-if="entry.highlights?.length" class="highlights-list">
        <li v-for="(highlight, index) in entry.highlights" :key="`${index}-${highlight}`" class="highlight-item">
          {{ highlight }}
        </li>
      </ul>

      <div v-if="entry.projects?.length" class="projects-section">
        <h5 class="subsection-label">Key Projects</h5>
        <div v-for="(project, index) in entry.projects" :key="`${index}-${project.name}`" class="project-item">
          <span class="project-name">{{ project.name }}</span>
          <p class="project-desc">{{ project.description }}</p>
        </div>
      </div>

      <div v-if="entry.certificate_url" class="cert-section">
        <h5 class="subsection-label">Certificate</h5>
        <a
          v-if="entry.certificate_url.endsWith('.pdf')"
          :href="entry.certificate_url"
          target="_blank"
          rel="noopener noreferrer"
          class="cert-pdf-link"
        >View Certificate PDF →</a>
        <a
          v-else
          :href="entry.certificate_url"
          target="_blank"
          rel="noopener noreferrer"
          class="cert-img-link"
        >
          <img :src="entry.certificate_url" alt="Certificate" class="cert-img" />
        </a>
      </div>

      <footer v-if="entry.tags?.length" class="tags-row">
        <component
          :is="item.tag ? RouterLink : 'span'"
          v-for="item in entry.tags"
          :key="item.name"
          v-bind="item.tag ? { to: { name: 'Projects', query: { page: 1, tag: item.tag } } } : {}"
          class="tag"
          :class="{ 'tag--link': Boolean(item.tag) }"
        >{{ item.name }}</component>
      </footer>
    </article>
  </Transition>
</template>

<style scoped>
.detail-card {
  background-color: var(--card-bg);
  border-radius: var(--border-radius);
  box-shadow: var(--shadow-md);
  padding: 2rem;
  border: 1px solid var(--border-color);
}

@media (max-width: 767px) {
  .detail-card {
    padding: 1.25rem;
    max-height: 44vh;
    overflow-y: auto;
  }
}

/* Header */
.detail-header {
  margin-bottom: 1.5rem;
}

.type-badge {
  display: inline-block;
  padding: 0.2rem 0.7rem;
  border-radius: 9999px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 0.75rem;
}

.badge--experience {
  background-color: rgba(14, 165, 233, 0.1);
  color: #0ea5e9;
}

.badge--education {
  background-color: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
}

.badge--certification {
  background-color: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
}

.detail-title {
  font-size: clamp(1.35rem, 3vw, 1.75rem);
  font-weight: 700;
  color: var(--text-dark);
  line-height: 1.2;
  margin-bottom: 0.5rem;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.85rem;
  color: var(--text-light);
}

.meta-org {
  font-weight: 600;
  color: var(--text-dark);
}

.meta-sep {
  opacity: 0.35;
}

.entry-summary {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-light);
  line-height: 1.55;
}

/* Highlights */
.highlights-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.highlight-item {
  font-size: 0.875rem;
  color: var(--text-light);
  padding-left: 1.25rem;
  position: relative;
  line-height: 1.6;
}

.highlight-item::before {
  content: '→';
  position: absolute;
  left: 0;
  color: var(--primary-color);
  font-size: 0.75rem;
  top: 0.1rem;
}

/* Projects */
.projects-section {
  margin-bottom: 1.5rem;
  border-top: 1px solid var(--border-color);
  padding-top: 1.25rem;
}

.subsection-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-light);
  margin-bottom: 0.875rem;
  font-family: "Inter", sans-serif;
}

.project-item {
  margin-bottom: 0.875rem;
}

.project-item:last-child {
  margin-bottom: 0;
}

.project-name {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-dark);
  margin-bottom: 0.2rem;
}

.project-desc {
  font-size: 0.82rem;
  color: var(--text-light);
  line-height: 1.55;
}

/* Certificate */
.cert-section {
  margin-bottom: 1.5rem;
  border-top: 1px solid var(--border-color);
  padding-top: 1.25rem;
}

.cert-img-link {
  display: block;
}

.cert-img {
  max-width: 100%;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: block;
}

.cert-pdf-link {
  font-size: 0.9rem;
  color: var(--primary-color);
  text-decoration: none;
}

.cert-pdf-link:hover { text-decoration: underline; }

/* Tags */
.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  border-top: 1px solid var(--border-color);
  padding-top: 1.25rem;
  margin-top: 0;
}

.tag {
  padding: 0.2rem 0.6rem;
  background-color: var(--bg-color);
  border: 1px solid var(--border-color);
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-light);
  font-family: var(--code-font);
  text-decoration: none;
}

.tag--link {
  transition: border-color 0.2s ease, color 0.2s ease;
  cursor: pointer;
}

.tag--link:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

/* Panel swap transition */
.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.panel-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.panel-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
