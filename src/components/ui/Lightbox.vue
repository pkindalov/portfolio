<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  modelValue: { type: Boolean, default: false }, // v-model
  images: { type: Array, default: () => [] },    // array of strings or objects { src, alt? }
  startIndex: { type: Number, default: 0 }
});
const emit = defineEmits(['update:modelValue', 'opened', 'closed']);

const visibleLocal = ref(Boolean(props.modelValue));
const indexLocal = ref(Math.max(0, Math.min(props.startIndex || 0, (props.images || []).length - 1)));
const loading = ref(true);
const imageWrap = ref(null);

const imagesNormalized = computed(() => {
  return (props.images || []).map(i => (typeof i === 'string' ? { src: i, alt: '' } : { src: i.src || '', alt: i.alt || '' }));
});

const currentSrc = computed(() => (imagesNormalized.value[indexLocal.value] || {}).src || '');
const currentAlt = computed(() => (imagesNormalized.value[indexLocal.value] || {}).alt || `Image ${indexLocal.value + 1}`);

watch(() => props.modelValue, (v) => {
  visibleLocal.value = !!v;
  if (visibleLocal.value) {
    indexLocal.value = Math.max(0, Math.min(props.startIndex || 0, imagesNormalized.value.length - 1));
    openActions();
  } else {
    closeActions();
  }
});

watch(() => props.startIndex, (v) => {
  if (visibleLocal.value) {
    indexLocal.value = Math.max(0, Math.min(v || 0, imagesNormalized.value.length - 1));
  }
});

watch(() => props.images, () => {
  indexLocal.value = Math.max(0, Math.min(indexLocal.value, imagesNormalized.value.length - 1));
});

function onImageLoad() {
  loading.value = false;
}

function openActions() {
  loading.value = true;
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', keyHandler);
  emit('opened');
}

function closeActions() {
  document.body.style.overflow = '';
  window.removeEventListener('keydown', keyHandler);
  emit('closed');
}

function close() {
  visibleLocal.value = false;
  emit('update:modelValue', false);
}

function prev() {
  if (imagesNormalized.value.length <= 1) return;
  loading.value = true;
  indexLocal.value = (indexLocal.value - 1 + imagesNormalized.value.length) % imagesNormalized.value.length;
}

function next() {
  if (imagesNormalized.value.length <= 1) return;
  loading.value = true;
  indexLocal.value = (indexLocal.value + 1) % imagesNormalized.value.length;
}

function keyHandler(ev) {
  if (!visibleLocal.value) return;
  if (ev.key === 'Escape') close();
  else if (ev.key === 'ArrowLeft') prev();
  else if (ev.key === 'ArrowRight') next();
}

onMounted(() => {
  if (visibleLocal.value) openActions();
});

onBeforeUnmount(() => {
  closeActions();
});
</script>

<template>
  <div v-if="visibleLocal" class="lb-overlay" role="dialog" aria-modal="true" @click.self="close">
    <button class="lb-close" @click="close" aria-label="Close (Esc)">✕</button>

    <div class="lb-content">
      <button v-if="imagesNormalized.length > 1" class="lb-nav lb-prev" @click.stop.prevent="prev" aria-label="Previous image">‹</button>

      <div class="lb-image-wrap" ref="imageWrap">
        <img :src="currentSrc" :alt="currentAlt" class="lb-image" @load="onImageLoad" />
        <div v-if="loading" class="lb-spinner">Loading…</div>
        <div class="lb-counter" v-if="imagesNormalized.length > 1">{{ indexLocal + 1 }} / {{ imagesNormalized.length }}</div>
      </div>

      <button v-if="imagesNormalized.length > 1" class="lb-nav lb-next" @click.stop.prevent="next" aria-label="Next image">›</button>
    </div>
  </div>
</template>

<style scoped>
.lb-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 10, 15, 0.75);
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.lb-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  max-width: 1200px;
  width: 100%;
  justify-content: center;
  position: relative;
}

.lb-image-wrap {
  max-width: 90%;
  max-height: 85vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  min-height: 120px;
}

.lb-image {
  max-width: 100%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 18px 40px rgba(2,6,23,0.6);
  background: #111;
}

.lb-spinner {
  position: absolute;
  color: #fff;
  background: rgba(0,0,0,0.45);
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
  font-size: 0.95rem;
}

.lb-nav {
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 2rem;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.lb-close {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 1.05rem;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  cursor: pointer;
  z-index: 1210;
}

.lb-counter {
  position: absolute;
  bottom: 0.6rem;
  right: 0.6rem;
  background: rgba(0,0,0,0.45);
  color: #fff;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  font-size: 0.85rem;
}

@media (max-width: 640px) {
  .lb-nav { width: 40px; height: 40px; font-size: 1.4rem; }
  .lb-close { top: 0.6rem; right: 0.6rem; }
}
</style>
