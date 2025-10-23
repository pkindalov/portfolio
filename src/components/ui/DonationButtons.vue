<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  buymeacoffee: { type: String, default: null },
  kofi: { type: String, default: null },
  paypal: { type: String, default: null },
  revolut: { type: String, default: null },
  hideForAdmin: { type: Boolean, default: true },
  isAdmin: { type: Boolean, default: false },
  delay: { type: Number, default: 0 },
  text: { type: String, default: 'Enjoy this project? Small donations keep the work going — any support is appreciated!' }
});

const emit = defineEmits(['click']);
const visible = ref(props.delay === 0);
let timer = null;
onMounted(() => {
  if (props.delay > 0) {
    timer = setTimeout(() => { visible.value = true; timer = null; }, props.delay);
  }
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); });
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
const hasAny = computed(() => !!(buymeacoffee.value || kofi.value || paypal.value || revolut.value));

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

      <!-- Ko-fi -->
      <a
          v-if="kofi"
          :href="kofi"
          class="donation-btn"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`Support on Ko-fi`"
          @click="clicked('kofi')"
      >
        <slot name="kofi">💛 Ko-fi</slot>
      </a>

      <!-- PayPal -->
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
