<!-- components/Switch.vue -->
<script setup>
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  labelOnText: { type: String, default: "On" },
  labelOffText: { type: String, default: "Off" },
});

// declare emit function (very lightweight)
const emit = defineEmits(["update:modelValue"]);
</script>

<template>
  <label class="toggle">
    <!-- controlled checkbox:
         `:checked="modelValue"` reads the parent's value
         `@change` emits the new checked value to the parent -->
    <input
      class="toggle-input"
      type="checkbox"
      :checked="modelValue"
      @change="emit('update:modelValue', $event.target.checked)"
    />

    <span class="toggle-track" aria-hidden="true">
      <span class="toggle-thumb"></span>
    </span>

    <span class="toggle-text" aria-hidden="true">
      {{ modelValue ? labelOnText : labelOffText }}
    </span>
  </label>
</template>

<style scoped>
/* your existing styles (kept minimal here) */
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
}
.toggle-input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  border: 0;
  white-space: nowrap;
}
.toggle-track {
  width: 3rem;
  height: 1.75rem;
  background: var(--border-color, #e5e7eb);
  border-radius: 9999px;
  position: relative;
  transition: background 0.2s;
}
.toggle-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 1.375rem;
  height: 1.375rem;
  background: #fff;
  border-radius: 50%;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
  transition: transform 0.18s;
}
.toggle-input:checked + .toggle-track {
  background: var(--primary-color, #4f46e5);
}
.toggle-input:checked + .toggle-track .toggle-thumb {
  transform: translateX(1.25rem);
}
.toggle-text {
  font-size: 0.9rem;
  color: var(--text-color, #374151);
}
</style>
