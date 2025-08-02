<script setup>
import SkillItem from "@/components/sections/skills/SkillItem.vue";

defineProps({
  title: String,
  skills: Array,
});
</script>

<template>
  <div class="skill-category">
    <h3 class="category-title">{{ title }}</h3>
    <SkillItem
      v-for="(skill, index) in skills"
      :key="index"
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
