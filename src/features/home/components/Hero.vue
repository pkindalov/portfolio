<script setup></script>

<template>
  <section id="home" class="hero">
    <div class="container">
      <div class="hero-content">
        <div class="hero-tag">
          <div class="tag-line"></div>
          <span>Web Developer</span>
        </div>

        <h1 class="hero-title">
          Crafting Digital Experiences with
          <span class="accent-text">Precision & Purpose</span>
        </h1>

        <p class="hero-description">
          I design and build modern web applications that balance aesthetic
          beauty with functional excellence, creating memorable digital products
          that users love.
        </p>

        <div class="hero-cta">
          <router-link to="/projects">
            <button class="primary-button">
              View Projects
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </router-link>

          <router-link to="/about">
            <button class="outline-button">About Me</button>
          </router-link>
        </div>
      </div>
    </div>

    <div class="scroll-indicator">
      <span>Scroll</span>
      <div class="scroll-icon"></div>
    </div>
  </section>
</template>

<style scoped>
/* Hero Section */
.hero {
  min-height: 100vh;
  display: flex;
  align-items: center;
  position: relative;
  padding-top: 7rem;
}

.hero-content {
  max-width: 600px;
}

.hero-tag {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
  color: var(--text-light);
  font-size: 0.95rem;
}

.tag-line {
  width: 2.5rem;
  height: 2px;
  background-color: var(--primary-color);
}

.hero-title {
  font-size: 2.5rem;
  margin-bottom: 1.5rem;
  line-height: 1.1;
  animation: fadeInUp 1s ease-out;
}

.accent-text {
  color: var(--primary-color);
}

.hero-description {
  color: var(--text-light);
  margin-bottom: 2rem;
  animation: fadeInUp 1s ease-out 0.2s;
  animation-fill-mode: both;
}

.hero-cta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  animation: fadeInUp 1s ease-out 0.4s;
  animation-fill-mode: both;
}

.scroll-indicator {
  position: absolute;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--text-light);
  font-size: 0.8rem;
  animation:
    fadeIn 1s ease-out 1s,
    bounce 2s infinite 1s;
  animation-fill-mode: both;
}

.scroll-icon {
  width: 1.5rem;
  height: 2.5rem;
  border: 2px solid var(--text-light);
  border-radius: 15px;
  margin-top: 0.5rem;
  position: relative;
}

.scroll-icon::before {
  content: "";
  position: absolute;
  width: 4px;
  height: 8px;
  background-color: var(--text-light);
  border-radius: 4px;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  animation: scrollDown 1.5s infinite;
}

@media (min-width: 768px) {
  .hero-title {
    font-size: 3.5rem;
  }
}

@media (min-width: 1024px) {
  .hero-title {
    font-size: 4rem;
  }
}

/* Animations */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes bounce {
  0%,
  20%,
  50%,
  80%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-10px);
  }
  60% {
    transform: translateY(-5px);
  }
}

@keyframes scrollDown {
  0% {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateX(-50%) translateY(10px);
  }
}

@media (min-width: 768px) {
  .hero-content .section-title {
    font-size: 4rem;
  }
}
</style>
