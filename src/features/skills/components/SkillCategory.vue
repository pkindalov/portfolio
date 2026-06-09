<script setup>
import SkillItem from "@/features/skills/components/SkillItem.vue";

defineProps({
  title: { type: String, default: "" },
  skills: { type: Array, default: () => [] },
});
</script>

<template>
  <div class="skill-category">
    <h3 class="category-title">{{ title }}</h3>
    <SkillItem
      v-for="skill in skills"
      :key="skill.name"
      :name="skill.name"
      :percent="skill.percent"
    />
  </div>
</template>

<style scoped>
.category-title {
  margin-bottom: 1.5rem;
  font-size: 1.25rem;
}
</style>
