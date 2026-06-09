<script setup>
const props = defineProps({
  classNameStr: { type: String, default: "" },
  to: { type: [String, Object], default: null },
})
</script>

<template>
  <router-link v-if="to" :to="to" :class="['tag', classNameStr]">
    <slot />
  </router-link>
  <span v-else :class="['tag', classNameStr]">
    <slot />
  </span>
</template>

<style scoped>
.tag {
  background-color: rgba(14, 165, 233, 0.1);
  color: var(--primary-color);
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  transition: background-color 0.2s ease-in-out, color 0.2s ease-in-out;
  text-decoration: none;
  display: inline-block;
}
.tag:hover {
  background-color: rgba(14, 165, 233, 0.2);
}
.tag:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
</style>
