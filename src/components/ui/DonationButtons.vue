<script setup>
import { computed } from 'vue';

const props = defineProps({
  buymeacoffee: { type: String, default: null },
  kofi: { type: String, default: null },
  paypal: { type: String, default: null },
  // optional single custom link object { href: string, text?: string, ariaLabel?: string }
  customLink: { type: Object, default: null },
  text: { type: String, default: 'Enjoy this project? Small donations keep the work going — any support is appreciated!' }
});

const emit = defineEmits(["click"]);

const hasAny = computed(() => {
  return !!(props.buymeacoffee || props.kofi || props.paypal || props.customLink);
});

function clicked(type) {
  // emit an event so parent can listen (analytics, etc.)
  emit('click', { type });
}
</script>

<template>
  <div class="donation" role="region" aria-label="Support the author" v-if="hasAny">
    <p v-if="text" class="donation-text">{{ text }}</p>

    <div class="donation-buttons">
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

      <a
          v-if="customLink"
          :href="customLink.href"
          class="donation-btn"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="customLink.ariaLabel || 'Donate'"
          @click="clicked('custom')"
      >
        <slot name="custom">{{ customLink.text || 'Support' }}</slot>
      </a>
    </div>
  </div>
</template>

<style scoped>
.donation {
  margin-top: 2rem;
  padding: 1rem;
  border-radius: 12px;
  background: #fbfbfc;
  border: 1px solid #eee;
  text-align: center;
}
.donation-text {
  margin: 0 0 0.75rem;
  color: #444;
  font-size: 0.95rem;
}
.donation-buttons {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.donation-btn {
  display: inline-block;
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid #e6e6e6;
  background: white;
  transition: transform .15s, box-shadow .15s;
  color: #111;
}
.donation-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(2,6,23,0.06); }
.donation-btn:focus { outline: 3px solid rgba(59,130,246,0.25); outline-offset: 2px; }
</style>
