<script setup>
import profileImg from "@/assets/images/me.webp";
import AboutStat from "@/features/about/components/AboutStat.vue";
import aboutStats, { yearsExperience } from "@/features/about/data/aboutStats.js";
import { onMounted } from "vue";
import { useCvFilesStore } from "@/features/cv/stores/cvFiles.js";

const cvFilesStore = useCvFilesStore();

onMounted(() => cvFilesStore.fetchActive());
</script>
<template>
  <section id="about" class="about">
    <div class="container">
      <div class="about-content">
        <div class="about-image">
          <img
            :src="profileImg"
            alt="Panayot Kindalov"
            loading="lazy"
            width="300"
            height="400"
          />
        </div>

        <div class="about-text">
          <h2 class="section-title">About Me</h2>

          <p>
            Hello! I'm Panayot, a passionate web developer with {{ yearsExperience }} years of
            professional experience in building websites and web applications.
          </p>

          <p>
            I enjoy working across the full technology stack, developing both
            the user-facing frontend interfaces and the server-side backend
            systems. This versatility allows me to create complete, efficient
            solutions for web projects of all sizes.
          </p>

          <p>
            When I'm not coding, you can find me exploring new technologies,
            learning about the latest web development trends, and continuously
            improving my skills.
          </p>

          <div class="about-stats">
            <AboutStat
              v-for="stat in aboutStats"
              :key="stat.id"
              :stat-number="stat.number"
              :stat-label="stat.label"
            />
          </div>

          <a :href="cvFilesStore.activeDownloadUrl" download class="primary-button">
            Download Resume
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.about-content {
  display: grid;
  grid-template-columns: 1fr;
  gap: 3rem;
}

.about-image {
  text-align: center;
}

.about-image img {
  border-radius: var(--border-radius);
  max-height: 25rem;
  object-fit: cover;
}

.about-text p {
  margin-bottom: 1.5rem;
  color: var(--text-light);
}

.about-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin: 2.5rem 0;
  justify-items: start;
}

@media (min-width: 768px) {
  .about-content {
    grid-template-columns: 18.75rem 1fr;
  }
}
</style>
