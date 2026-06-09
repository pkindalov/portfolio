<script setup>

</script>

<template>
  <section class="hero-section">
    <div class="container">
      <div class="hero-content">
        <div class="hero-icon">
          <i class="fas fa-heart" aria-hidden="true"></i>
        </div>
        <h1 class="section-title">My Personal Life & Hobbies</h1>
        <p class="hero-description">
          Beyond the professional world, I'm passionate about various
          activities that bring joy, creativity, and balance to my life. Each
          hobby represents a different facet of my personality and contributes
          to my personal growth.
        </p>
        <div class="hero-badges">
          <div class="hero-badge">
            <i class="fas fa-user" aria-hidden="true"></i>
            <span>Personal Journey</span>
          </div>
          <div class="hero-badge">
            <i class="fas fa-sparkles" aria-hidden="true"></i>
            <span>Continuous Learning</span>
          </div>
        </div>
      </div>
    </div>
  </section>

</template>

<style scoped>
.hero-section {
  background: linear-gradient(135deg, var(--hero-gradient-start, #dbeafe), var(--hero-gradient-end, #e0e7ff));
  padding: 5rem 0;
}

.hero-content {
  text-align: center;
  max-width: 64rem;
  margin: 5rem auto;
}

.hero-icon {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.hero-icon i {
  background-color: #fff;
  padding: 1rem;
  border-radius: 50%;
  box-shadow: var(--shadow-lg);
  color: var(--primary-color);
  width: 4rem;
  height: 4rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* remove the circular background for this hero-icon only */
.hero-icon--no-bg i {
  background-color: transparent !important;
  box-shadow: none !important;
  padding: 0 !important;
  border-radius: 0 !important;
  width: auto !important;
  height: auto !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  color: var(--primary-color);
}


.hero-content .section-title {
  font-size: 3rem;
  font-weight: 700;
  color: var(--text-dark);
  margin-bottom: 1.5rem;
}

.hero-description {
  font-size: 1.25rem;
  color: var(--text-light);
  line-height: 1.75;
  margin-bottom: 2rem;
}

.hero-badges {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
  font-size: 0.875rem;
  color: var(--text-light);
}

.hero-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hero-badge i {
  width: 1rem;
  height: 1rem;
}

@media (min-width: 1024px) {
  .hero-badges {
    gap: 4rem;
  }
}
</style>