<script setup>
import {ref, computed, watch, onMounted, onBeforeUnmount, nextTick} from 'vue';

const props = defineProps({
  modelValue: {type: Boolean, default: false},
  images: {type: Array, default: () => []}, // array of string or { src, fullSrc?, srcset?, alt? }
  startIndex: {type: Number, default: 0}
});
const emit = defineEmits(['update:modelValue', 'opened', 'closed']);

const visibleLocal = ref(Boolean(props.modelValue));
const indexLocal = ref(clampIndex(props.startIndex || 0, props.images));
const loading = ref(true);
const wrapperRef = ref(null);
const imgRef = ref(null);

const scale = ref(1);
const minScale = 1;
const maxScale = 4;
const tx = ref(0);
const ty = ref(0);

let pointers = new Map();
let lastPinchDistance = null;
let lastPanPoint = null;
let isPanning = false;

const usingFull = ref(false);
const imgs = computed(() => (props.images || []).map(i => typeof i === 'string' ? {
  src: i,
  fullSrc: '',
  srcset: '',
  alt: ''
} : {
  src: i.src || '',
  fullSrc: i.fullSrc || i.full || i.fullsrc || '',
  srcset: i.srcset || '',
  alt: i.alt || ''
}));

const current = computed(() => imgs.value[indexLocal.value] || {src: '', fullSrc: '', srcset: '', alt: ''});
const currentSrc = computed(() => current.value.src);
const currentFull = computed(() => current.value.fullSrc);
const currentAlt = computed(() => current.value.alt || `Image ${indexLocal.value + 1}`);

const displaySrc = computed(() => {
  // if we've switched to full version or if zoom >1 and full exists, prefer full
  if (usingFull.value && currentFull.value) return currentFull.value;
  if (scale.value > 1 && currentFull.value) return currentFull.value;
  return currentSrc.value || currentFull.value || '';
});
const displaySrcSet = computed(() => current.value.srcset || '');

const imageStyle = computed(() => ({
  transform: `translate(${tx.value}px, ${ty.value}px) scale(${scale.value})`,
  transition: !isPanning && scale.value === 1 ? 'transform 160ms ease' : 'none',
  willChange: 'transform'
}));

watch(() => props.modelValue, v => {
  visibleLocal.value = Boolean(v);
  if (visibleLocal.value) {
    indexLocal.value = clampIndex(props.startIndex || 0, props.images);
    openLightbox();
  } else {
    closeLightbox();
  }
});
watch(() => props.startIndex, v => {
  if (visibleLocal.value) indexLocal.value = clampIndex(v || 0, props.images);
});
watch(() => props.images, () => {
  indexLocal.value = Math.max(0, Math.min(indexLocal.value, imgs.value.length - 1));
});
watch(indexLocal, () => {
  resetZoom();
  loading.value = true;
  nextTick(() => clampPan());
});

onMounted(() => {
  if (visibleLocal.value) openLightbox();
});
onBeforeUnmount(() => {
  closeLightbox();
});

function clampIndex(i, arr) {
  const total = Array.isArray(arr) ? arr.length : 0;
  let idx = Number.isFinite(i) ? i : 0;
  if (total === 0) return 0;
  return Math.max(0, Math.min(idx, total - 1));
}

function preload(src) {
  if (!src) return Promise.resolve();
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

function openLightbox() {
  loading.value = true;
  document.body.classList.add('no-scroll');
  window.addEventListener('keydown', onKey);
  emit('opened');
}

function closeLightbox() {
  document.body.classList.remove('no-scroll');
  window.removeEventListener('keydown', onKey);
  emit('closed');
}

function onKey(ev) {
  if (!visibleLocal.value) return;
  if (ev.key === 'Escape') close();
  else if (ev.key === 'ArrowLeft') prev();
  else if (ev.key === 'ArrowRight') next();
}

function close() {
  visibleLocal.value = false;
  emit('update:modelValue', false);
}

function prev() {
  if (imgs.value.length <= 1) return;
  indexLocal.value = (indexLocal.value - 1 + imgs.value.length) % imgs.value.length;
}

function next() {
  if (imgs.value.length <= 1) return;
  indexLocal.value = (indexLocal.value + 1) % imgs.value.length;
}

function clampPan() {
  if (!imgRef.value || !wrapperRef.value) return;
  const imgRect = imgRef.value.getBoundingClientRect();
  const wrapRect = wrapperRef.value.getBoundingClientRect();

  const effW = imgRect.width * scale.value;
  const effH = imgRect.height * scale.value;

  // buffer so user can slightly drag past edges
  const buffer = Math.min(60, Math.abs((wrapRect.width - effW) / 2));

  const maxX = Math.max(0, (effW - wrapRect.width) / 2) + buffer;
  const maxY = Math.max(0, (effH - wrapRect.height) / 2) + buffer;

  tx.value = Math.max(-maxX, Math.min(tx.value, maxX));
  ty.value = Math.max(-maxY, Math.min(ty.value, maxY));
}

function setScaleCentered(newScale, cx = null, cy = null) {
  newScale = Math.max(minScale, Math.min(newScale, maxScale));
  if (newScale === scale.value) return;

  if (cx !== null && cy !== null && imgRef.value && wrapperRef.value) {
    const imgRect = imgRef.value.getBoundingClientRect();
    const curTx = tx.value, curTy = ty.value;
    const px = cx - imgRect.left;
    const py = cy - imgRect.top;
    const delta = newScale / scale.value;
    tx.value = curTx - ((px - imgRect.width / 2) * (delta - 1));
    ty.value = curTy - ((py - imgRect.height / 2) * (delta - 1));
  }

  scale.value = newScale;
  clampPan();
}

async function zoomIn() {
  const target = Math.min(maxScale, scale.value * 1.5);
  if (currentFull.value && !usingFull.value) {
    loading.value = true;
    await preload(currentFull.value).catch(() => {
    });
    usingFull.value = true;
    await nextTick();
    loading.value = false;
  }
  // zoom centered at wrapper center
  const wrap = wrapperRef.value && wrapperRef.value.getBoundingClientRect();
  const cx = wrap ? (wrap.left + wrap.width / 2) : null;
  const cy = wrap ? (wrap.top + wrap.height / 2) : null;
  setScaleCentered(target, cx, cy);
}

function zoomOut() {
  setScaleCentered(Math.max(minScale, scale.value / 1.5));
}

function resetZoom() {
  scale.value = 1;
  tx.value = 0;
  ty.value = 0;
  lastPinchDistance = null;
  pointers.clear();
  lastPanPoint = null;
  isPanning = false;
  usingFull.value = false;
}

function onLoad() {
  loading.value = false;
  resetZoom();
  nextTick(() => clampPan());
}

function distance(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function onPointerDown(e) {
  if (e && e.preventDefault) e.preventDefault();

  pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
  try {
    e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
  } catch { /* pointer capture unsupported for this event */ }

  if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    lastPinchDistance = distance(pts[0], pts[1]);
    isPanning = true;
  } else {
    lastPanPoint = {x: e.clientX, y: e.clientY};
    isPanning = false;
  }
}

function onPointerMove(e) {
  if (e && e.preventDefault) e.preventDefault();

  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});

  if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    const d = distance(pts[0], pts[1]);
    if (lastPinchDistance) {
      const ratio = d / lastPinchDistance;
      // pinch center midpoint
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * ratio)), cx, cy);
      lastPinchDistance = d;
    } else lastPinchDistance = d;
    isPanning = true;
    return;
  }

  if (pointers.size === 1 && lastPanPoint) {
    const p = pointers.values().next().value;
    const dx = p.x - lastPanPoint.x;
    const dy = p.y - lastPanPoint.y;
    if (!isPanning && Math.hypot(dx, dy) > 2) isPanning = true;
    tx.value += dx;
    ty.value += dy;
    lastPanPoint = {x: p.x, y: p.y};
    clampPan();
  }
}

function onPointerUp(e) {
  if (e && e.preventDefault) e.preventDefault();
  pointers.delete(e.pointerId);
  try {
    e.target.releasePointerCapture && e.target.releasePointerCapture(e.pointerId);
  } catch { /* pointer already released */ }
  if (pointers.size < 2) lastPinchDistance = null;
  if (pointers.size === 0) lastPanPoint = null;
  isPanning = false;
}

/* double-click / double-tap */
function onDouble(e) {
  if (e && e.preventDefault) e.preventDefault();
  const x = e.clientX, y = e.clientY;
  if (scale.value <= 1) setScaleCentered(2, x, y);
  else resetZoom();
}

/* wheel zoom (desktop) */
function onWheel(e) {
  if (e && e.preventDefault) e.preventDefault();
  // zoom factor
  const factor = e.deltaY < 0 ? 1.12 : 0.88;
  setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * factor)), e.clientX, e.clientY);
}
</script>

<template>
  <div v-if="visibleLocal" class="lb-overlay" role="dialog" aria-modal="true" @click.self="close">
    <button class="lb-close" @click="close" aria-label="Close">✕</button>

    <div class="lb-content">
      <div
          ref="wrapperRef"
          class="lb-wrapper"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @dblclick="onDouble"
          @wheel="onWheel"
      >
        <img
            ref="imgRef"
            :src="displaySrc"
            :srcset="displaySrcSet"
            :alt="currentAlt"
            class="lb-img"
            :style="imageStyle"
            @load="onLoad"
            draggable="false"
        />
        <div v-if="loading" class="lb-spinner">Loading…</div>
      </div>

      <div class="lb-footer">
        <div class="left">
          <button class="nav" @click="prev" :disabled="imgs.length <= 1">‹</button>
        </div>

        <div class="center">
          <div class="counter">{{ indexLocal + 1 }} / {{ imgs.length }}</div>
        </div>

        <div class="right">
          <button class="zoom" @click="zoomOut" :disabled="scale <= minScale">−</button>
          <button class="zoom" @click="zoomIn" :disabled="scale >= maxScale">+</button>
          <button class="zoom" @click="resetZoom" :disabled="scale === 1">Reset</button>
          <button class="nav" @click="next" :disabled="imgs.length <= 1">›</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lb-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100000;
  overscroll-behavior: contain;
}

.lb-content {
  width: 100%;
  max-width: 75rem;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.4rem;
}

.lb-wrapper {
  width: 100%;
  max-height: calc(100vh - 96px);
  height: calc(100vh - 96px);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  background: #111;
  border-radius: 10px;
  touch-action: none; /* important to fully control gestures */
}

.lb-img {
  pointer-events: none; /* wrapper handles events */
  user-select: none;
  -webkit-user-drag: none;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  will-change: transform;
  display: block;
}

.lb-spinner {
  position: absolute;
  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
}

.lb-footer {
  width: calc(100% - 0.5rem);
  max-width: 75rem;
  margin-top: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.35rem;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.left, .center, .right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.nav {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  border: none;
  width: 2.625rem;
  height: 2.625rem;
  border-radius: 8px;
  font-size: 1.2rem;
  cursor: pointer;
  transition: background 0.2s ease-in-out;
}
.nav:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
}
.nav:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.7);
  outline-offset: 2px;
}
.nav:disabled {
  opacity: 0.4
}

.zoom {
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  border: none;
  padding: 0.3rem 0.5rem;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s ease-in-out;
}
.zoom:hover {
  background: rgba(0, 0, 0, 0.7);
}
.zoom:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.7);
  outline-offset: 2px;
}

.counter {
  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-weight: 600;
}

.lb-close {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  z-index: 101;
  background: rgba(255, 255, 255, 0.06);
  border: none;
  color: #fff;
  padding: 0.35rem 0.5rem;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s ease-in-out;
}
.lb-close:hover {
  background: rgba(255, 255, 255, 0.16);
}
.lb-close:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.7);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .lb-wrapper {
    max-height: calc(100vh - 76px);
    height: calc(100vh - 76px);
    border-radius: 0;
  }
}
</style>
