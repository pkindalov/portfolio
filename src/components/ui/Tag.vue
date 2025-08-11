<script setup>
defineProps({
  classNameStr: String,
});
</script>

<template>
  <span :class="classNameStr" class="tag">
    <slot></slot>
  </span>
</template>

<style scoped>
.tag {
  background-color: rgba(14, 165, 233, 0.1);
  color: var(--primary-color);
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
}
</style>
