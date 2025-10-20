<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  images: { type: Array, default: () => [] },
  startIndex: { type: Number, default: 0 }
});
const emit = defineEmits(['update:modelValue', 'opened', 'closed']);

const visibleLocal = ref(Boolean(props.modelValue));
const indexLocal = ref(clampIndexInitial(props.startIndex || 0, props.images));
const loading = ref(true);
const imageWrap = ref(null);
const imgEl = ref(null);

const scale = ref(1);
const minScale = 1;
const maxScale = 3;
const translateX = ref(0);
const translateY = ref(0);

let pointers = new Map();
let lastTouchDistance = null;
let lastPan = null;
let lastTapTime = 0;

/* we do NOT navigate by swiping anymore -- keep only panning */
let isPanning = false;

const imagesNormalized = computed(() =>
    (props.images || []).map(i => {
      if (typeof i === 'string') return { src: i, fullSrc: '', srcset: '', alt: '' };
      return { src: i.src || '', fullSrc: i.fullSrc || i.full || i.fullsrc || '', srcset: i.srcset || '', alt: i.alt || '' };
    })
);

const currentItem = computed(() => imagesNormalized.value[indexLocal.value] || { src: '', fullSrc: '', srcset: '', alt: '' });
const currentSrc = computed(() => currentItem.value.src || '');
const currentFull = computed(() => currentItem.value.fullSrc || '');
const currentSrcset = computed(() => currentItem.value.srcset || '');
const currentAlt = computed(() => currentItem.value.alt || `Image ${indexLocal.value + 1}`);

// show higher-res when zooming if available
// Prefer a higher-res source when zoomed OR when we explicitly requested the fullSrc
const displaySrc = computed(() => {
  // if we explicitly set usingFullSrc, use it
  if (usingFullSrc.value && currentFull.value) return currentFull.value;
  // fallback behavior: if zoomed and full is available prefer full
  if (scale.value > 1 && currentFull.value) return currentFull.value;
  // otherwise use normal src
  return currentSrc.value || currentFull.value || '';
});

const displaySrcSet = computed(() => currentSrcset.value || '');
const usingFullSrc = ref(false);

const imageStyle = computed(() => ({
  transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
  touchAction: scale.value > 1 ? 'none' : 'pan-y',
  transition: scale.value === 1 && !isPanning ? 'transform 160ms ease' : 'none'
}));

const showZoomControls = true;

// wrapper touch-action: we handle gestures and panning directly, so keep 'none'
const wrapTouchAction = computed(() => 'none');

watch(() => props.modelValue, (v) => {
  visibleLocal.value = !!v;
  if (visibleLocal.value) {
    indexLocal.value = clampIndex(props.startIndex || 0, props.images);
    openActions();
  } else {
    closeActions();
  }
});
watch(() => props.startIndex, (v) => {
  if (visibleLocal.value) indexLocal.value = clampIndex(v || 0, props.images);
});
watch(() => props.images, () => {
  indexLocal.value = Math.max(0, Math.min(indexLocal.value, imagesNormalized.value.length - 1));
});
watch(indexLocal, () => {
  doResetZoom();
  loading.value = true;
  nextTick().then(() => {});
});
onMounted(() => { if (visibleLocal.value) openActions(); });
onBeforeUnmount(() => { closeActions(); });

/* helpers */
function preloadImage(src) {
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve(); // resolve on error to avoid blocking
    img.src = src;
  });
}

function clampIndexInitial(i, images) {
  const total = Array.isArray(images) ? images.length : 0;
  let idx = Number.isFinite(i) ? i : 0;
  if (total === 0) return 0;
  if (idx < 0) return 0;
  if (idx >= total) return total - 1;
  return idx;
}
function clampIndex(i, images) { return clampIndexInitial(i, images); }

function onImageLoad() {
  loading.value = false;
  resetFit();
  nextTick(() => clampTranslate());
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
  indexLocal.value = (indexLocal.value - 1 + imagesNormalized.value.length) % imagesNormalized.value.length;
}
function next() {
  if (imagesNormalized.value.length <= 1) return;
  indexLocal.value = (indexLocal.value + 1) % imagesNormalized.value.length;
}
function keyHandler(ev) {
  if (!visibleLocal.value) return;
  if (ev.key === 'Escape') close();
  else if (ev.key === 'ArrowLeft') prev();
  else if (ev.key === 'ArrowRight') next();
}

function setScaleCentered(newScale, centerX = null, centerY = null) {
  newScale = Math.max(minScale, Math.min(newScale, maxScale));
  if (newScale === scale.value) return;
  if (centerX !== null && centerY !== null && imgEl.value && imageWrap.value) {
    const imgRect = imgEl.value.getBoundingClientRect();
    const currentOffsetX = translateX.value;
    const currentOffsetY = translateY.value;
    const px = centerX - imgRect.left;
    const py = centerY - imgRect.top;
    const deltaScale = newScale / scale.value;
    translateX.value = currentOffsetX - ((px - imgRect.width / 2) * (deltaScale - 1));
    translateY.value = currentOffsetY - ((py - imgRect.height / 2) * (deltaScale - 1));
  }
  scale.value = newScale;
  clampTranslate();
}

async function doZoomIn() {
  const targetScale = Math.min(maxScale, scale.value * 1.5);

  // if there's a higher-res 'full' source and we haven't started using it,
  // preload it first, then switch to it before actually applying the scale
  if (currentFull.value && !usingFullSrc.value) {
    loading.value = true; // show spinner while loading
    try {
      await preloadImage(currentFull.value);
    } finally {
      // switch to full source (DOM will update to use it)
      usingFullSrc.value = true;
      // small tick so the new src gets applied in DOM
      await nextTick();
      loading.value = false;
    }
    // now apply the zoom (image already loaded or at least requested)
    setScaleCentered(targetScale);
    return;
  }

  // no full-src or already using full, just zoom
  setScaleCentered(targetScale);
}

function doZoomOut() { setScaleCentered(Math.max(minScale, scale.value / 1.5)); }
function doResetZoom() {
  scale.value = 1;
  translateX.value = 0;
  translateY.value = 0;
  lastTouchDistance = null;
  pointers.clear();
  lastPan = null;
  isPanning = false;

  // go back to normal src when resetting zoom
  usingFullSrc.value = false;
}

/* reset fit makes sure the first display fits modal bounds (avoid oversized start) */
function resetFit() {
  // reset transform so browser computes dimensions reliably
  scale.value = 1;
  translateX.value = 0;
  translateY.value = 0;
  // no further action required — CSS ensures max-width/max-height:100% causing image to fit
}

function clampTranslate() {
  if (!imgEl.value || !imageWrap.value) return;
  const imgRect = imgEl.value.getBoundingClientRect();
  const wrapRect = imageWrap.value.getBoundingClientRect();

  const effW = imgRect.width * scale.value;
  const effH = imgRect.height * scale.value;

  // when image smaller than wrapper allow small drag buffer
  const buffer = Math.min(40, Math.abs((wrapRect.width - effW) / 2));

  const maxX = Math.max(0, (effW - wrapRect.width) / 2) + buffer;
  const maxY = Math.max(0, (effH - wrapRect.height) / 2) + buffer;

  translateX.value = Math.max(-maxX, Math.min(translateX.value, maxX));
  translateY.value = Math.max(-maxY, Math.min(translateY.value, maxY));
}

/* pointer & touch handlers (pinch-to-zoom, drag-to-pan) */
/* Note: no flick/swipe navigation: dragging will only pan the image. */

function distanceBetween(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx*dx + dy*dy); }

function onPointerDown(ev) {
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId);
  if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    lastTouchDistance = distanceBetween(pts[0], pts[1]);
    isPanning = true;
  } else {
    lastPan = { x: ev.clientX, y: ev.clientY };
    isPanning = false;
  }
}

function onPointerMove(ev) {
  if (!pointers.has(ev.pointerId)) return;
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

  if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    const dist = distanceBetween(pts[0], pts[1]);
    if (lastTouchDistance) {
      const ratio = dist / lastTouchDistance;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * ratio)), midX, midY);
      lastTouchDistance = dist;
    } else lastTouchDistance = dist;
    isPanning = true;
  } else if (pointers.size === 1 && lastPan) {
    const p = pointers.values().next().value;
    const dx = p.x - lastPan.x;
    const dy = p.y - lastPan.y;
    // small movement threshold
    if (!isPanning && Math.hypot(dx, dy) > 3) isPanning = true;
    translateX.value += dx;
    translateY.value += dy;
    lastPan = { x: p.x, y: p.y };
    clampTranslate();
  }
}

function onPointerUp(ev) {
  pointers.delete(ev.pointerId);
  try { ev.target.releasePointerCapture && ev.target.releasePointerCapture(ev.pointerId); } catch (e) {}
  if (pointers.size < 2) lastTouchDistance = null;
  if (pointers.size === 0) lastPan = null;
  isPanning = false;
}

/* touch handlers for mobile (same behavior) */
function onTouchStart(ev) {
  const touches = ev.touches;
  if (touches.length === 2) {
    lastTouchDistance = distanceBetween({ x: touches[0].clientX, y: touches[0].clientY }, { x: touches[1].clientX, y: touches[1].clientY });
    isPanning = true;
  } else if (touches.length === 1) {
    lastPan = { x: touches[0].clientX, y: touches[0].clientY };
    isPanning = false;
  }
  const now = Date.now();
  if (touches.length === 1 && now - lastTapTime < 300) {
    const touch = touches[0];
    if (scale.value <= 1) setScaleCentered(2, touch.clientX, touch.clientY);
    else doResetZoom();
    lastTapTime = 0;
  } else if (touches.length === 1) lastTapTime = now;
}

function onTouchMove(ev) {
  const touches = ev.touches;
  if (touches.length === 2) {
    const a = { x: touches[0].clientX, y: touches[0].clientY };
    const b = { x: touches[1].clientX, y: touches[1].clientY };
    const dist = distanceBetween(a, b);
    if (lastTouchDistance) {
      const ratio = dist / lastTouchDistance;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * ratio)), midX, midY);
      lastTouchDistance = dist;
    } else lastTouchDistance = dist;
    isPanning = true;
  } else if (touches.length === 1 && lastPan) {
    const t = touches[0];
    const dx = t.clientX - lastPan.x;
    const dy = t.clientY - lastPan.y;
    if (!isPanning && Math.hypot(dx, dy) > 3) isPanning = true;
    translateX.value += dx;
    translateY.value += dy;
    lastPan = { x: t.clientX, y: t.clientY };
    clampTranslate();
  }
}

function onTouchEnd(ev) {
  if (ev.touches.length < 2) lastTouchDistance = null;
  if (ev.touches.length === 0) lastPan = null;
  isPanning = false;
}

function onDoubleClick(ev) {
  const x = ev.clientX; const y = ev.clientY;
  if (scale.value <= 1) setScaleCentered(2, x, y); else doResetZoom();
}

function onWheel(ev) {
  const delta = -ev.deltaY;
  const factor = delta > 0 ? 1.12 : 0.88;
  const cx = ev.clientX; const cy = ev.clientY;
  setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * factor)), cx, cy);
}
</script>

<template>
  <div v-if="visibleLocal" class="lb-overlay" role="dialog" aria-modal="true" @click.self="close">
    <button class="lb-close" @click="close" aria-label="Close (Esc)">✕</button>

    <div class="lb-content">
      <div
          class="lb-image-wrap"
          ref="imageWrap"
          :style="{ touchAction: wrapTouchAction }"
          @pointerdown.passive="onPointerDown"
          @pointermove.passive="onPointerMove"
          @pointerup.passive="onPointerUp"
          @pointercancel.passive="onPointerUp"
          @wheel.prevent="onWheel"
          @dblclick.prevent="onDoubleClick"
          @touchstart.passive="onTouchStart"
          @touchmove.passive="onTouchMove"
          @touchend.passive="onTouchEnd"
      >
        <img
            :src="displaySrc"
            :srcset="displaySrcSet"
            :alt="currentAlt"
            class="lb-image"
            :style="imageStyle"
            @load="onImageLoad"
            draggable="false"
            ref="imgEl"
        />
        <div v-if="loading" class="lb-spinner">Loading…</div>

        <!-- top-left zoom controls (handy on large screens) -->
<!--        <div class="lb-zoom-controls top" v-if="showZoomControls">-->
<!--          <button class="zoom-btn" @click.stop.prevent="doZoomOut" :disabled="scale <= minScale">−</button>-->
<!--          <button class="zoom-btn" @click.stop.prevent="doZoomIn" :disabled="scale >= maxScale">+</button>-->
<!--          <button class="zoom-btn reset" @click.stop.prevent="doResetZoom" :disabled="scale === 1">Reset</button>-->
<!--        </div>-->
      </div>

      <!-- footer: arrows, counter, and duplicated zoom controls (always visible) -->
      <div class="lb-footer" role="toolbar" aria-label="Image controls">
        <div class="footer-left">
          <button class="lb-nav lb-prev" @click.stop.prevent="prev" aria-label="Previous image" :disabled="imagesNormalized.length <= 1">‹</button>
        </div>

        <div class="footer-center">
          <div class="lb-counter" v-if="imagesNormalized.length > 0">{{ indexLocal + 1 }} / {{ imagesNormalized.length }}</div>
        </div>

        <div class="footer-right">
          <div class="lb-zoom-controls bottom" v-if="showZoomControls">
            <button class="zoom-btn" @click.stop.prevent="doZoomOut" :disabled="scale <= minScale">−</button>
            <button class="zoom-btn" @click.stop.prevent="doZoomIn" :disabled="scale >= maxScale">+</button>
            <button class="zoom-btn reset" @click.stop.prevent="doResetZoom" :disabled="scale === 1">Reset</button>
          </div>

          <button class="lb-nav lb-next" @click.stop.prevent="next" aria-label="Next image" :disabled="imagesNormalized.length <= 1">›</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* overlay */
.lb-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 10, 15, 0.85);
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
}

/* content wrapper */
.lb-content {
  width: 100%;
  max-width: 1200px;
  max-height: 100vh;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* image area */
.lb-image-wrap {
  width: 100%;
  /* desktop: leave gaps for footer space; mobile: see media query */
  max-height: calc(100vh - 96px);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: transparent;
  border-radius: 10px;
  touch-action: none;
}

/* image sizing: ensure it fits the container initially */
.lb-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 18px 40px rgba(2,6,23,0.6);
  background: #111;
  user-select: none;
  -webkit-user-drag: none;
  will-change: transform;
  cursor: grab;
}
.lb-image:active { cursor: grabbing; }

/* spinner */
.lb-spinner {
  position: absolute;
  color: #fff;
  background: rgba(0,0,0,0.45);
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
  font-size: 0.95rem;
}

/* top-left zoom controls */
.lb-zoom-controls.top {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  display: flex;
  gap: 0.4rem;
  z-index: 1210;
}

/* footer region */
.lb-footer {
  width: calc(100% - 1rem);
  max-width: 1200px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.5rem;
  padding: 0.45rem 0.6rem;
  border-radius: 10px;
  background: rgba(255,255,255,0.03);
  box-shadow: 0 6px 18px rgba(2,6,23,0.12);
}

/* footer sections */
.footer-left, .footer-center, .footer-right {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

/* nav buttons (now in footer) */
.lb-nav {
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 1.6rem;
  width: 44px;
  height: 44px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.lb-nav:disabled { opacity: 0.45; cursor: not-allowed; }

/* counter */
.lb-counter {
  color: #fff;
  font-weight: 600;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: rgba(0,0,0,0.45);
  font-size: 0.95rem;
}

/* bottom zoom controls (duplicate) */
.lb-zoom-controls.bottom { display:flex; gap:0.4rem; align-items:center; }

/* zoom buttons */
.zoom-btn {
  background: rgba(0,0,0,0.5);
  color: #fff;
  border: none;
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
}
.zoom-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.zoom-btn.reset { background: rgba(255,255,255,0.06); color: #fff; }

/* close */
.lb-close {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  background: rgba(255,255,255,0.06);
  border: none;
  color: #fff;
  font-size: 1.05rem;
  padding: 0.35rem 0.5rem;
  border-radius: 6px;
  cursor: pointer;
  z-index: 1210;
}

/* responsive: vertical mobile fix */
@media (max-width: 640px) {
  .lb-overlay { padding: 0; }
  .lb-content { max-width: 100vw; width: 100vw; padding: 0; }
  /* use nearly-fullscreen for vertical phones; subtract footer height so footer is visible */
  .lb-image-wrap { max-height: calc(100vh - 76px); border-radius: 0; }
  .lb-footer { width: calc(100% - 0.75rem); margin: 0.25rem; border-radius: 8px; }
  .lb-nav { width: 40px; height: 40px; font-size: 1.4rem; }
  .lb-zoom-controls.top { top: 0.45rem; left: 0.45rem; }
}

/* landscape phones & tablets: keep large area */
@media (min-width: 641px) and (max-width: 900px) {
  .lb-image-wrap { max-height: calc(100vh - 96px); }
}
</style>
