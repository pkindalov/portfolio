<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { cvSections, typeConfig } from '../data/cvData.js';

const props = defineProps({
  activeId: {
    type: String,
    default: null,
  },
  entries: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(['update:activeId']);

const entryEls = ref({});

const setEntryRef = function(el, id) {
  if (el) entryEls.value[id] = el;
  else delete entryEls.value[id];
};

const groupedSections = computed(function() {
  return cvSections.map(function(section) {
    return {
      ...section,
      entries: props.entries.filter(function(e) { return e.type === section.type; }),
    };
  }).filter(function(section) { return section.entries.length > 0; });
});

let suppressScrollSpy = false;
let suppressTimer = null;
let scrollDebounceTimer = null;

const selectEntry = function(id) {
  emit('update:activeId', id);
  const el = entryEls.value[id];
  if (el) {
    suppressScrollSpy = true;
    clearTimeout(suppressTimer);
    suppressTimer = setTimeout(function() { suppressScrollSpy = false; }, 600);
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
};

const handleScroll = function() {
  if (suppressScrollSpy) return;
  clearTimeout(scrollDebounceTimer);
  scrollDebounceTimer = setTimeout(function() {
    const targetY = window.innerWidth < 768 ? window.innerHeight * 0.7 : window.innerHeight * 0.4;
    let closestId = null;
    let closestDist = Infinity;

    Object.entries(entryEls.value).forEach(function([id, el]) {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const dist = Math.abs(midY - targetY);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = id;
      }
    });

    if (closestId && closestId !== props.activeId) {
      emit('update:activeId', closestId);
    }
  }, 180);
};

onMounted(function() {
  window.addEventListener('scroll', handleScroll, { passive: true });
});

onUnmounted(function() {
  window.removeEventListener('scroll', handleScroll);
  clearTimeout(suppressTimer);
  clearTimeout(scrollDebounceTimer);
});
</script>

<template>
  <nav class="cv-timeline" aria-label="Career timeline">
    <div
      v-for="section in groupedSections"
      :key="section.type"
      class="timeline-section"
    >
      <div class="section-label">
        <span
          class="section-label-dot"
          :style="{ backgroundColor: typeConfig[section.type]?.color }"
        ></span>
        {{ section.label }}
      </div>

      <div
        v-for="(entry, index) in section.entries"
        :key="entry.id"
        :ref="(el) => setEntryRef(el, entry.id)"
        class="timeline-entry"
        :class="{ active: activeId === entry.id }"
        :style="{ '--entry-color': typeConfig[entry.type]?.color }"
        role="button"
        :aria-pressed="activeId === entry.id"
        :aria-label="`${entry.title} at ${entry.organization}`"
        tabindex="0"
        @click="selectEntry(entry.id)"
        @keydown.enter="selectEntry(entry.id)"
        @keydown.space.prevent="selectEntry(entry.id)"
      >
        <div class="entry-indicator">
          <div class="indicator-connector" :class="{ invisible: index === 0 }"></div>
          <div class="indicator-dot"></div>
          <div class="indicator-connector connector-grow" :class="{ invisible: index === section.entries.length - 1 }"></div>
        </div>

        <div class="entry-body">
          <span class="entry-period">{{ entry.period }}</span>
          <h4 class="entry-title">{{ entry.title }}</h4>
          <span class="entry-org">{{ entry.organization }}</span>
        </div>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.cv-timeline {
  padding: 0.25rem 0;
}

.timeline-section {
  margin-bottom: 1.75rem;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-light);
  margin-bottom: 0.5rem;
  padding-left: 0.25rem;
}

.section-label-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex-shrink: 0;
}

.timeline-entry {
  display: grid;
  grid-template-columns: 1.5rem 1fr;
  border-radius: var(--border-radius);
  cursor: pointer;
  padding-right: 0.5rem;
  transition: background-color 0.2s ease;
  outline: none;
}

.timeline-entry:hover {
  background-color: rgba(14, 165, 233, 0.04);
}

.timeline-entry.active {
  background-color: rgba(14, 165, 233, 0.07);
}

.timeline-entry:focus-visible {
  box-shadow: 0 0 0 2px var(--primary-color);
}

/* Indicator column */
.entry-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.indicator-connector {
  width: 1.5px;
  flex: 0 0 0.875rem;
  background-color: var(--border-color);
}

.connector-grow {
  flex: 1;
  min-height: 0.875rem;
}

.indicator-connector.invisible {
  background-color: transparent;
}

.indicator-dot {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  background-color: var(--border-color);
  border: 2px solid var(--bg-color);
  flex-shrink: 0;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.timeline-entry.active .indicator-dot {
  background-color: var(--entry-color);
  transform: scale(1.35);
}

.timeline-entry:hover:not(.active) .indicator-dot {
  background-color: #9ca3af;
}

/* Body column */
.entry-body {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.5rem 0 0.75rem 0.5rem;
}

.entry-period {
  font-size: 0.7rem;
  color: var(--text-light);
  font-weight: 500;
  font-family: var(--code-font);
}

.entry-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-dark);
  line-height: 1.3;
  transition: color 0.2s ease;
  font-family: "Inter", sans-serif;
}

.timeline-entry.active .entry-title {
  color: var(--entry-color);
}

.entry-org {
  font-size: 0.775rem;
  color: var(--text-light);
}
</style>
