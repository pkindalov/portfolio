<script setup>
import FocusItem from "@/features/current-focus/components/FocusItem.vue";
import {focuses} from "@/features/current-focus/data/focuses.js";

</script>

<template>
  <section id="current-focus" class="current-focus">
    <div class="container">
      <h2 class="section-title">What I'm Working On</h2>

      <div class="focus-grid">
        <FocusItem v-if="focuses && focuses.length > 0" v-for="(focus, index) of focuses" :key="index"
                   :header="focus.header" :status="focus.status" :description="focus.description"
                   :progressNumPercent="focus.progressNumPercent" :milestonesCompleted="focus.milestonesCompleted"
                   :milestonesActive="focus.milestonesActive"/>
      </div>
    </div>
  </section>
</template>

<style scoped>
*,
*::before,
*::after {
  box-sizing: border-box;
}


.current-focus {
  padding: clamp(40px, 6vw, 100px) 0;
  background-color: #f8f9fa;
}

.focus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: clamp(16px, 3vw, 40px);
  margin-top: clamp(24px, 4vw, 50px);
}

@media (max-width: 420px) {
  .section-title {
    font-size: 2rem;
    margin: 2.5rem 0;
  }

  .focus-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
}
</style>