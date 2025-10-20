<script setup>
import {ref, watch, computed, onMounted, onBeforeUnmount, nextTick} from 'vue';

const props = defineProps({
  modelValue: {type: Boolean, default: false}, // v-model
  images: {type: Array, default: () => []},    // string or { src, fullSrc?, srcset?, alt? }
  startIndex: {type: Number, default: 0}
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

let startSwipe = null; // { x, y, t, startScale }
let isPanning = false;

/* normalize images */
const imagesNormalized = computed(() =>
    (props.images || []).map(i => {
      if (typeof i === 'string') return {src: i, fullSrc: '', srcset: '', alt: ''};
      return {
        src: i.src || '',
        fullSrc: i.fullSrc || i.full || i.fullsrc || '',
        srcset: i.srcset || '',
        alt: i.alt || ''
      };
    })
);

const currentItem = computed(() => imagesNormalized.value[indexLocal.value] || {
  src: '',
  fullSrc: '',
  srcset: '',
  alt: ''
});
const currentSrc = computed(() => currentItem.value.src || '');
const currentFull = computed(() => currentItem.value.fullSrc || '');
const currentSrcset = computed(() => currentItem.value.srcset || '');
const currentAlt = computed(() => currentItem.value.alt || `Image ${indexLocal.value + 1}`);

// prefer higher-res when zooming
const displaySrc = computed(() => (scale.value > 1 && currentFull.value) ? currentFull.value : (currentSrc.value || currentFull.value || ''));
const displaySrcSet = computed(() => currentSrcset.value || '');

const imageStyle = computed(() => ({
  transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
  touchAction: scale.value > 1 ? 'none' : 'pan-y',
  transition: scale.value === 1 && !isPanning ? 'transform 160ms ease' : 'none'
}));

const showZoomControls = true;

/* dynamic touch-action for wrapper:
   when zoomed -> none (we handle all gestures)
   when not zoomed -> none too so we control pan immediately (user requested direct drag)
*/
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
  nextTick().then(() => {
  });
});
onMounted(() => {
  if (visibleLocal.value) openActions();
});
onBeforeUnmount(() => {
  closeActions();
});

function clampIndexInitial(i, images) {
  const total = Array.isArray(images) ? images.length : 0;
  let idx = Number.isFinite(i) ? i : 0;
  if (total === 0) return 0;
  if (idx < 0) return 0;
  if (idx >= total) return total - 1;
  return idx;
}

function clampIndex(i, images) {
  return clampIndexInitial(i, images);
}

function onImageLoad() {
  loading.value = false;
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
  if (ev.key === 'Escape') close(); else if (ev.key === 'ArrowLeft') prev(); else if (ev.key === 'ArrowRight') next();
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

function doZoomIn() {
  setScaleCentered(Math.min(maxScale, scale.value * 1.5));
}

function doZoomOut() {
  setScaleCentered(Math.max(minScale, scale.value / 1.5));
}

function doResetZoom() {
  scale.value = 1;
  translateX.value = 0;
  translateY.value = 0;
  lastTouchDistance = null;
  pointers.clear();
  lastPan = null;
  startSwipe = null;
  isPanning = false;
}

function clampTranslate() {
  if (!imgEl.value || !imageWrap.value) return;
  const imgRect = imgEl.value.getBoundingClientRect();
  const wrapRect = imageWrap.value.getBoundingClientRect();

  const effW = imgRect.width * scale.value;
  const effH = imgRect.height * scale.value;

  // when image is smaller than wrapper, allow some small movement but clamp to avoid huge blank gaps
  const extraX = Math.max(0, (effW - wrapRect.width) / 2);
  const extraY = Math.max(0, (effH - wrapRect.height) / 2);

  // allow a small "drag buffer" even when effW < wrapRect.width so user can nudge image slightly
  const buffer = Math.min(40, Math.abs((wrapRect.width - effW) / 2));
  const maxX = Math.max(0, extraX) + buffer;
  const maxY = Math.max(0, extraY) + buffer;
  translateX.value = Math.max(-maxX, Math.min(translateX.value, maxX));
  translateY.value = Math.max(-maxY, Math.min(translateY.value, maxY));
}


function distanceBetween(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function onPointerDown(ev) {
  pointers.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
  ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId);
  if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    lastTouchDistance = distanceBetween(pts[0], pts[1]);
    startSwipe = null;
    isPanning = false;
  } else {
    lastPan = {x: ev.clientX, y: ev.clientY};
    // record start swipe including startScale
    startSwipe = {x: ev.clientX, y: ev.clientY, t: Date.now(), startScale: scale.value};
    isPanning = false;
  }
}

function onPointerMove(ev) {
  if (!pointers.has(ev.pointerId)) return;
  pointers.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});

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
    startSwipe = null;
    isPanning = true;
  } else if (pointers.size === 1 && lastPan) {
    // Always pan with single-finger drag (even if scale === 1)
    const p = pointers.values().next().value;
    const dx = p.x - lastPan.x;
    const dy = p.y - lastPan.y;
    // small movement threshold before marking as panning to avoid accidental tiny shifts
    if (!isPanning && Math.hypot(dx, dy) > 3) isPanning = true;
    translateX.value += dx;
    translateY.value += dy;
    lastPan = {x: p.x, y: p.y};
    clampTranslate();
  }
}

function onPointerUp(ev) {
  // determine flick navigation only if gesture started unzoomed and ended unzoomed and was a quick flick
  if (startSwipe && startSwipe.startScale === 1 && scale.value === 1) {
    const dx = ev.clientX - startSwipe.x;
    const dy = ev.clientY - startSwipe.y;
    const absX = Math.abs(dx), absY = Math.abs(dy);
    const timeDelta = Math.max(1, Date.now() - startSwipe.t); // avoid divide by zero
    const velocity = absX / timeDelta; // px per ms

    // require reasonably fast flick and mostly-horizontal
    const velocityThreshold = 0.5; // px/ms => ~500 px/s
    const distanceThreshold = 40; // minimum distance

    if (velocity > velocityThreshold && absX > absY * 1.5 && absX > distanceThreshold) {
      if (dx < 0) next(); else prev();
    } else {
      // not a flick -> keep the pan position (user wanted to drag the image)
      // but softly snap back if we're outside allowed area
      clampTranslate();
    }
  } else {
    // if not candidate for flick navigation, ensure panning clamps
    clampTranslate();
  }

  pointers.delete(ev.pointerId);
  try {
    ev.target.releasePointerCapture && ev.target.releasePointerCapture(ev.pointerId);
  } catch (e) {
  }
  if (pointers.size < 2) lastTouchDistance = null;
  if (pointers.size === 0) lastPan = null;
  if (pointers.size === 0) startSwipe = null;
  isPanning = false;
}

/* Touch handlers (mobile) */
function onTouchStart(ev) {
  const touches = ev.touches;
  if (touches.length === 2) {
    lastTouchDistance = distanceBetween({x: touches[0].clientX, y: touches[0].clientY}, {
      x: touches[1].clientX,
      y: touches[1].clientY
    });
    startSwipe = null;
    isPanning = true;
  } else if (touches.length === 1) {
    lastPan = {x: touches[0].clientX, y: touches[0].clientY};
    startSwipe = {x: touches[0].clientX, y: touches[0].clientY, t: Date.now(), startScale: scale.value};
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
    const a = {x: touches[0].clientX, y: touches[0].clientY};
    const b = {x: touches[1].clientX, y: touches[1].clientY};
    const dist = distanceBetween(a, b);
    if (lastTouchDistance) {
      const ratio = dist / lastTouchDistance;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * ratio)), midX, midY);
      lastTouchDistance = dist;
    } else lastTouchDistance = dist;
    startSwipe = null;
    isPanning = true;
  } else if (touches.length === 1 && lastPan) {
    const t = touches[0];
    const dx = t.clientX - lastPan.x;
    const dy = t.clientY - lastPan.y;
    if (!isPanning && Math.hypot(dx, dy) > 3) isPanning = true;
    translateX.value += dx;
    translateY.value += dy;
    lastPan = {x: t.clientX, y: t.clientY};
    clampTranslate();
  }
}

function onTouchEnd(ev) {
  // Handle flick only when gesture started unzoomed
  if (startSwipe && startSwipe.startScale === 1 && scale.value === 1) {
    const changed = ev.changedTouches && ev.changedTouches[0];
    if (changed) {
      const dx = changed.clientX - startSwipe.x;
      const dy = changed.clientY - startSwipe.y;
      const absX = Math.abs(dx), absY = Math.abs(dy);
      const timeDelta = Math.max(1, Date.now() - startSwipe.t);
      const velocity = absX / timeDelta;
      const velocityThreshold = 0.5;
      const distanceThreshold = 40;
      if (velocity > velocityThreshold && absX > absY * 1.5 && absX > distanceThreshold) {
        if (dx < 0) next(); else prev();
        startSwipe = null;
        isPanning = false;
        return;
      }
    }
  }

  if (ev.touches.length < 2) lastTouchDistance = null;
  if (ev.touches.length === 0) lastPan = null;
  if (ev.touches.length === 0) startSwipe = null;
  isPanning = false;
}

/* double-click / double-tap */
function onDoubleClick(ev) {
  const x = ev.clientX;
  const y = ev.clientY;
  if (scale.value <= 1) setScaleCentered(2, x, y); else doResetZoom();
}

/* wheel zoom */
function onWheel(ev) {
  const delta = -ev.deltaY;
  const factor = delta > 0 ? 1.12 : 0.88;
  const cx = ev.clientX;
  const cy = ev.clientY;
  setScaleCentered(Math.max(minScale, Math.min(maxScale, scale.value * factor)), cx, cy);
}
</script>

<template>
  <div v-if="visibleLocal" class="lb-overlay" role="dialog" aria-modal="true" @click.self="close">
    <button class="lb-close" @click="close" aria-label="Close (Esc)">✕</button>

    <div class="lb-content">
      <button
          v-if="imagesNormalized.length > 1"
          class="lb-nav lb-prev"
          @click.stop.prevent="prev"
          aria-label="Previous image"
      >‹
      </button>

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

        <div class="lb-zoom-controls" v-if="showZoomControls">
          <button class="zoom-btn" @click.stop.prevent="doZoomOut" :disabled="scale <= minScale">−</button>
          <button class="zoom-btn" @click.stop.prevent="doZoomIn" :disabled="scale >= maxScale">+</button>
          <button class="zoom-btn reset" @click.stop.prevent="doResetZoom" :disabled="scale === 1">Reset</button>
        </div>

        <div class="lb-counter" v-if="imagesNormalized.length > 1">{{ indexLocal + 1 }} / {{
            imagesNormalized.length
          }}
        </div>
      </div>

      <button
          v-if="imagesNormalized.length > 1"
          class="lb-nav lb-next"
          @click.stop.prevent="next"
          aria-label="Next image"
      >›
      </button>
    </div>
  </div>
</template>

<style scoped>
.lb-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 10, 15, 0.85);
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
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
  width: calc(100% - 160px);
  max-width: 100%;
  max-height: 90vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: transparent;
  border-radius: 8px;
  touch-action: none;
}

.lb-image {
  max-width: 100%;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 18px 40px rgba(2, 6, 23, 0.6);
  background: #111;
  user-select: none;
  -webkit-user-drag: none;
  will-change: transform;
  cursor: grab;
}

.lb-image:active {
  cursor: grabbing;
}

.lb-spinner {
  position: absolute;
  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  padding: 0.35rem 0.6rem;
  border-radius: 6px;
  font-size: 0.95rem;
}

.lb-nav {
  background: rgba(255, 255, 255, 0.06);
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
  top: 1rem;
  right: 1rem;
  background: rgba(255, 255, 255, 0.06);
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
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  font-size: 0.85rem;
}

.lb-zoom-controls {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  display: flex;
  gap: 0.4rem;
  z-index: 1210;
}

.zoom-btn {
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  border: none;
  padding: 0.35rem 0.55rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
}

.zoom-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.zoom-btn.reset {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}

@media (max-width: 640px) {
  .lb-overlay {
    padding: 0.25rem;
  }

  .lb-image-wrap {
    width: 100vw;
    height: 100vh;
    max-height: 100vh;
    max-width: 100vw;
    border-radius: 0;
  }

  .lb-image {
    max-width: none;
    max-height: none;
    width: auto;
    height: auto;
  }

  .lb-nav {
    width: 40px;
    height: 40px;
    font-size: 1.4rem;
  }

  .lb-close {
    top: 0.6rem;
    right: 0.6rem;
  }

  .lb-zoom-controls {
    top: 0.4rem;
    left: 0.4rem;
    gap: 0.25rem;
  }
}
</style>
