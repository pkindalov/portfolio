<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  buymeacoffee: { type: String, default: null },
  kofi: { type: String, default: null }, // full ko-fi URL (or username)
  paypal: { type: String, default: null },
  revolut: { type: String, default: null },
  hideForAdmin: { type: Boolean, default: true },
  isAdmin: { type: Boolean, default: false },
  delay: { type: Number, default: 0 },
  text: { type: String, default: 'Enjoy this project? Small donations keep the work going — any support is appreciated!' },
  kofiMode: { type: String, default: 'auto' } // 'auto' | 'widget' | 'button'
});

const emit = defineEmits(['click']);

// visibility with optional delay
const visible = ref(props.delay === 0);
let delayTimer = null;
onMounted(() => {
  if (props.delay > 0) {
    delayTimer = setTimeout(() => { visible.value = true; delayTimer = null; }, props.delay);
  }
});
onBeforeUnmount(() => { if (delayTimer) clearTimeout(delayTimer); });

// normalize: treat empty/whitespace strings as not provided
const norm = (v) => {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return String(v);
  const t = v.trim();
  return t.length ? t : null;
};

const buymeacoffee = computed(() => norm(props.buymeacoffee));
const kofi = computed(() => norm(props.kofi));
const paypal = computed(() => norm(props.paypal));
const revolut = computed(() => norm(props.revolut));
const hasAny = computed(() => Boolean(buymeacoffee.value || kofi.value || paypal.value || revolut.value));

// Ko-fi widget state
const kofiWidgetLoaded = ref(false);
const kofiWidgetError = ref(false);
const showKofiButton = ref(false);
const useWidgetRendered = computed(() => kofiWidgetLoaded.value && (props.kofiMode === 'widget' || props.kofiMode === 'auto') && !kofiWidgetError.value && Boolean(kofi.value));

// track injected DOM nodes by widget so we can remove them later
let injectedNodes = [];

// simple global widget state to prevent re-inserting script many times
const widgetState = {
  loaded: false,
  loading: false,
  error: false,
  promise: null
};

// helper: extract username from ko-fi url or raw handle
function extractKofiName(urlOrHandle) {
  if (!urlOrHandle) return null;
  const s = urlOrHandle.trim();
  if (!s.includes('://') && !s.includes('.')) return s.replace(/^\/+|\/+$/g, '');
  try {
    const parsed = new URL(s);
    const parts = parsed.pathname.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : null;
  } catch {
    return s.replace(/^\/+|\/+$/g, '');
  }
}

// load ko-fi overlay script once
function ensureKofiScriptLoaded() {
  if (widgetState.loaded) return Promise.resolve(true);
  if (widgetState.loading && widgetState.promise) return widgetState.promise;

  widgetState.loading = true;
  widgetState.promise = new Promise((resolve, reject) => {
    const id = 'kofi-overlay-widget';
    if (document.getElementById(id)) {
      // script tag exists; wait briefly for global to appear
      const waitForGlobal = () => {
        if (window.kofiWidgetOverlay) {
          widgetState.loaded = true;
          widgetState.loading = false;
          resolve(true);
        } else {
          setTimeout(() => {
            if (window.kofiWidgetOverlay) {
              widgetState.loaded = true;
              widgetState.loading = false;
              resolve(true);
            } else {
              widgetState.error = true;
              widgetState.loading = false;
              reject(new Error('kofi widget not available'));
            }
          }, 1200);
        }
      };
      waitForGlobal();
      return;
    }

    const script = document.createElement('script');
    script.id = id;
    script.src = 'https://storage.ko-fi.com/cdn/scripts/overlay-widget.js';
    script.async = true;
    script.onload = () => {
      widgetState.loaded = true;
      widgetState.loading = false;
      resolve(true);
    };
    script.onerror = () => {
      widgetState.error = true;
      widgetState.loading = false;
      reject(new Error('kofi widget script failed to load'));
    };
    document.head.appendChild(script);

    // timeout fallback
    setTimeout(() => {
      if (widgetState.loaded) return;
      if (!widgetState.loaded && !widgetState.error) {
        widgetState.error = true;
        widgetState.loading = false;
        reject(new Error('kofi widget load timeout'));
      }
    }, 3000);
  });

  return widgetState.promise;
}

// record delta nodes injected to body by the widget: snapshot before -> draw -> snapshot after
async function tryRenderKofiWidget() {
  const username = extractKofiName(kofi.value);
  if (!username) {
    kofiWidgetError.value = true;
    showKofiButton.value = true;
    return;
  }

  // snapshot current body children (we will compare by node reference)
  const before = Array.from(document.body.children);

  try {
    await ensureKofiScriptLoaded();

    if (window.kofiWidgetOverlay && typeof window.kofiWidgetOverlay.draw === 'function') {
      // call draw - Ko-fi injects floating UI into document.body (not inside our component)
      try {
        window.kofiWidgetOverlay.draw(username, {
          type: 'floating-chat',
          'floating-chat.donateButton.text': 'Support Me',
          'floating-chat.donateButton.background-color': '#00b9fe',
          'floating-chat.donateButton.text-color': '#fff',
          'floating-chat.floatingchat-container': '35.5rem'
        });

        // wait a tick so DOM nodes get inserted
        await new Promise((r) => setTimeout(r, 120));

        // compute newly added nodes
        const after = Array.from(document.body.children);
        injectedNodes = after.filter(n => before.indexOf(n) === -1);

        // if we found injected nodes, mark loaded and hide fallback button
        if (injectedNodes.length > 0) {
          kofiWidgetLoaded.value = true;
          kofiWidgetError.value = false;
          showKofiButton.value = false;

          // apply small positioning fix so widget sits at right/bottom instead of left
          injectedNodes.forEach((n) => {
            try {
              // make sure node is visible and positioned fixed if possible
              // set sensible defaults but do not override existing style entirely
              if (n && n.style) {
                // prefer right alignment
                n.style.right = (n.style.right && n.style.right !== 'auto') ? n.style.right : '18px';
                // ensure it's at the bottom
                n.style.bottom = (n.style.bottom && n.style.bottom !== 'auto') ? n.style.bottom : '18px';
                // safeguard position fixed
                if (!['fixed', 'absolute', 'sticky'].includes(getComputedStyle(n).position)) {
                  n.style.position = 'fixed';
                }
                // ensure a high z-index so it is clickable
                if (!n.style.zIndex) n.style.zIndex = '99999';
                // add data attribute for traceability
                n.setAttribute('data-kofi-injected', 'true');
              }
            } catch { /* styling the injected node is best-effort */ }
          });
        } else {
          // no obvious injected nodes -> treat as fallback
          kofiWidgetError.value = true;
          showKofiButton.value = true;
        }
      } catch {
        // draw failed
        kofiWidgetError.value = true;
        showKofiButton.value = true;
      }
    } else {
      kofiWidgetError.value = true;
      showKofiButton.value = true;
    }
  } catch {
    // script failed to load
    kofiWidgetError.value = true;
    showKofiButton.value = true;
  }
}

// remove injected nodes on unmount or when we need to tear down
function cleanupInjectedKofiNodes() {
  if (injectedNodes && injectedNodes.length) {
    injectedNodes.forEach((n) => {
      try {
        if (n && n.parentNode) n.parentNode.removeChild(n);
      } catch { /* ignore */ }
    });
  }
  injectedNodes = [];
  kofiWidgetLoaded.value = false;
  kofiWidgetError.value = false;
}

// initial behaviour on mount
onMounted(() => {
  if (!kofi.value) return;
  const mode = (props.kofiMode || 'auto').toLowerCase();
  if (mode === 'button') {
    showKofiButton.value = true;
    return;
  }
  // in 'widget' or 'auto' try to render widget
  // in 'auto' show button first and switch off when widget loads; in 'widget' show nothing until widget succeeds/fails
  showKofiButton.value = (mode === 'auto');
  tryRenderKofiWidget();
});

// cleanup on unmount so widget disappears when user navigates away
onBeforeUnmount(() => {
  cleanupInjectedKofiNodes();
});

// Expose click emitter for buttons
function clicked(type) {
  emit('click', { type });
}
</script>

<template>
  <div
      class="donation"
      role="region"
      aria-label="Support the author"
      v-if="visible && hasAny && !(hideForAdmin && isAdmin)"
  >
    <p v-if="text" class="donation-text">{{ text }}</p>

    <div class="donation-buttons" role="group" aria-label="Donation links">
      <!-- Buy Me A Coffee -->
      <a
          v-if="buymeacoffee"
          :href="buymeacoffee"
          class="donation-btn"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`Support on Buy Me A Coffee`"
          @click="clicked('buymeacoffee')"
      >
        <slot name="buymeacoffee">☕ Buy me a coffee</slot>
      </a>

      <template v-if="kofi">
        <div v-if="useWidgetRendered" id="kofi-widget-placeholder" aria-hidden="true"></div>
        <a
            v-if="showKofiButton"
            :href="kofi"
            class="donation-btn"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`Support on Ko-fi`"
            @click="clicked('kofi')"
        >
          <slot name="kofi">💛 Ko-fi</slot>
        </a>
      </template>

      <a
          v-if="paypal"
          :href="paypal"
          class="donation-btn"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`Donate via PayPal`"
          @click="clicked('paypal')"
      >
        <slot name="paypal">💸 Donate (PayPal)</slot>
      </a>

      <!-- Revolut -->
      <a
          v-if="revolut"
          :href="revolut"
          class="donation-btn"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`Donate via Revolut`"
          @click="clicked('revolut')"
      >
        <slot name="revolut">🔵 Revolut</slot>
      </a>
    </div>
  </div>
</template>

<style scoped>
.donation {
  margin-top: 3rem;
}
.donation-text {
  margin: 0 0 0.4rem;
  color: #444;
  font-size: 0.95rem;
}
.donation-buttons {
  display: inline-flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
}
.donation-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.28rem 0.6rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid transparent;
  background: transparent;
  transition: transform .12s, background-color .12s, border-color .12s;
  color: inherit;
  line-height: 1;
  font-size: 0.95rem;
}
.donation-btn:hover {
  transform: translateY(-2px);
  background-color: rgba(0,0,0,0.04);
  border-color: rgba(0,0,0,0.06);
}
.donation-btn:focus {
  outline: 3px solid rgba(59,130,246,0.15);
  outline-offset: 2px;
}
</style>
