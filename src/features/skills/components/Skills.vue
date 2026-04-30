<script setup>
import SkillCategory from "@/features/skills/components/SkillCategory.vue";
import skillCategories from "@/features/skills/data/skillData.js";
</script>

<template>
  <!-- Skills Section -->
  <section id="skills" class="skills">
    <div class="container">
      <h2 class="section-title">Skills & Expertise</h2>
      <div class="skills-grid">
        <SkillCategory
          v-for="category in skillCategories"
          :key="category.id"
          :title="category.title"
          :skills="category.skills"
        />
      </div>
    </div>
  </section>
</template>
<style scoped>
/* Skills Section */
.skills {
  background-color: var(--card-bg);
}

.skills-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 3rem;
}

@media (min-width: 768px) {
  .skills-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
