<script setup>
import profileImg from "@/assets/images/me.jpeg";
import Stat from "@/components/sections/about/Stat.vue";
</script>
<template>
  <section id="about" class="about">
    <div class="container">
      <div class="about-content">
        <div class="about-image">
          <img :src="profileImg" alt="Panayot Kindalov" />
        </div>

        <div class="about-text">
          <h2 class="section-title">About Me</h2>

          <p>
            Hello! I'm Panayot, a passionate web developer with 4 years of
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
            <Stat stat-number="4+" stat-label="Years Experience" />
            <Stat stat-number="Full-Stack" stat-label="Web Development" />
            <Stat stat-number="Problem" stat-label="Solver" />
          </div>

          <button class="primary-button">Download Resume</button>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
/* About Section */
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
  max-height: 400px;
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
}

/* .stat {
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 2rem;
  font-weight: 700;
  color: var(--primary-color);
  margin-bottom: 0.5rem;
}

.stat-label {
  color: var(--text-light);
  font-size: 0.95rem;
} */

@media (min-width: 768px) {
  .about-content {
    grid-template-columns: 300px 1fr;
  }
}
</style>
