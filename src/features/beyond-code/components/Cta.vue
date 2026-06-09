<script setup>

</script>

<template>
  <section class="cta-section">
    <div class="container">
      <h2 class="cta-title">Let's Connect Over Shared Interests</h2>
      <p class="cta-description">
        Do you share any of these hobbies? I'd love to connect with fellow
        enthusiasts, share experiences, and learn from each other's journeys.
      </p>
      <router-link to="/contact">
        <button class="primary-button">Get In Touch</button>
      </router-link>

    </div>
  </section>
</template>

<style scoped>
.cta-section {
  background: linear-gradient(135deg, var(--primary-color) 0%, #4f46e5 100%);
  padding: 4rem 0;
  text-align: center;
}

.cta-title {
  font-size: 2.25rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 1rem;
}

.cta-description {
  color: #bfdbfe;
  font-size: 1.125rem;
  margin-bottom: 2rem;
  max-width: 32rem;
  margin-left: auto;
  margin-right: auto;
}

.cta-section .primary-button {
  background-color: #fff;
  color: var(--primary-color);
  padding: 0.75rem 2rem;
  font-size: 1.125rem;
  font-weight: 600;
}

.cta-section .primary-button:hover {
  background-color: rgba(255, 255, 255, 0.88);
}
</style>