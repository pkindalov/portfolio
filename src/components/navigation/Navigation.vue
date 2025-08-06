<template>
  <header :class="['navbar', { scrolled }]">
    <div class="container">
      <!-- Logo always brings you to Home -->
      <router-link to="/" class="logo" @click="closeMobileMenu">
        <div class="logo-wrapper">
          <span class="logo-bracket">&lt;</span>
          <span class="logo-p">P</span><span class="logo-name">Kindalov</span>
          <span class="logo-bracket">/&gt;</span>
        </div>
      </router-link>

      <!-- Desktop nav -->
      <nav class="nav-links">
        <router-link
          to="/"
          class="nav-link"
          :class="{ active: isActiveRoute('/') }"
          >Home</router-link
        >
        <router-link
          to="/projects"
          class="nav-link"
          :class="{ active: isActiveRoute('/projects') }"
          >Projects</router-link
        >

        <router-link to="/skills" class="nav-link" :class="{active: isActiveRoute('/skills')}">Skills</router-link>
        <router-link to="/about" class="nav-link" :class="{ active: isActiveRoute('/about') }">About</router-link>
        <router-link to="/contact" class="nav-link" :class="{ active: isActiveRoute('/contact') }">Contact</router-link>
<!--        <a-->
<!--          href="/skills"-->
<!--          class="nav-link"-->
<!--          :class="{ active: isActiveRoute('/skills') }"-->
<!--          >Skills</a-->
<!--        >-->
<!--        <a-->
<!--          href="/about"-->
<!--          class="nav-link"-->
<!--          :class="{ active: isActiveRoute('/about') }"-->
<!--          >About</a-->
<!--        >-->
<!--        <a-->
<!--          href="#contact"-->
<!--          class="nav-link"-->
<!--          :class="{ active: activeSection === 'contact' }"-->
<!--          @click="scrollTo('#contact')"-->
<!--          >Contact</a-->
<!--        >-->
      </nav>

      <!-- CTA -->
      <button class="cta-button" @click="$router.push('/contact')">
        Get in Touch
      </button>

      <!-- Mobile Menu Button -->
      <button
        class="mobile-menu-button"
        :class="{ active: menuOpen }"
        @click="toggleMobileMenu"
        aria-label="Toggle menu"
      >
        <span></span><span></span><span></span>
      </button>

      <!-- Mobile Menu -->
      <div :class="['mobile-menu', { active: menuOpen }]">
        <router-link to="/" class="mobile-nav-link" @click="closeMobileMenu"
          >Home</router-link
        >
        <router-link
          to="/projects"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >Projects</router-link
        >
        <a
          href="#skills"
          class="mobile-nav-link"
          @click.prevent="scrollTo('#skills')"
          >Skills</a
        >
        <a
          href="#about"
          class="mobile-nav-link"
          @click.prevent="scrollTo('#about')"
          >About</a
        >
        <a
          href="#contact"
          class="mobile-nav-link"
          @click.prevent="scrollTo('#contact')"
          >Contact</a
        >
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

// Mobile menu state
const menuOpen = ref(false);
function toggleMobileMenu() {
  menuOpen.value = !menuOpen.value;
}
function closeMobileMenu() {
  menuOpen.value = false;
}

// Track scroll → add .scrolled and highlight in-page sections
const scrolled = ref(false);
const activeSection = ref("");

function handleScroll() {
  scrolled.value = window.scrollY > 50;

  // only track sections when on Home
  if (route.path === "/") {
    const offset = window.scrollY + 200;
    document.querySelectorAll("section[id]").forEach((sec) => {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      activeSection.value =
        offset >= top && offset < bottom ? sec.id : activeSection.value;
    });
  }
}

onMounted(() => {
  window.addEventListener("scroll", handleScroll);
  handleScroll();
});
onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});

// Active route helper
function isActiveRoute(path) {
  return route.path === path;
}

// Smooth scroll helper
function scrollTo(selector) {
  closeMobileMenu();
  const el = document.querySelector(selector);
  if (el) {
    window.scrollTo({
      top: el.offsetTop - 80,
      behavior: "smooth",
    });
  }
}
</script>

<style scoped>
/* Navbar */
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 1000;
  padding: 1rem 0;
  transition: var(--transition);
}

.navbar.scrolled {
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-sm);
}

.navbar .container {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo-wrapper {
  display: inline-flex;
  align-items: center;
  font-family: var(--code-font);
  font-weight: 600;
  letter-spacing: -0.5px;
  transition: transform 0.3s ease;
}

.logo-wrapper:hover {
  transform: translateY(-2px);
}

.logo-bracket {
  color: var(--primary-color);
  font-weight: 500;
  opacity: 0.9;
}

.logo-p {
  color: var(--primary-color);
  font-weight: 700;
  font-size: 1.6rem;
  margin-right: -1px;
}

.logo-name {
  color: var(--text-dark);
  font-weight: 600;
}

.logo-wrapper::before {
  content: "";
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 0;
  height: 2px;
  background-color: var(--primary-color);
  transition: width 0.3s ease;
}

.logo-wrapper:hover::before {
  width: 100%;
}

.nav-links {
  display: none;
}

.nav-link {
  margin: 0 1rem;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text-light);
  position: relative;
  transition: var(--transition);
}

.nav-link::after {
  content: "";
  position: absolute;
  width: 0;
  height: 2px;
  bottom: -4px;
  left: 0;
  background-color: var(--primary-color);
  transition: var(--transition);
}

.nav-link:hover,
.nav-link.active {
  color: var(--text-dark);
}

.nav-link:hover::after,
.nav-link.active::after {
  width: 100%;
}

.cta-button {
  display: none;
  background-color: var(--primary-color);
  color: white;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: var(--border-radius);
  font-weight: 500;
  cursor: pointer;
  transition: var(--transition);
}

.cta-button:hover {
  background-color: var(--primary-dark);
}

.mobile-menu-button {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 30px;
  height: 20px;
  background: transparent;
  border: none;
  cursor: pointer;
  z-index: 1010;
}

.mobile-menu-button span {
  width: 100%;
  height: 2px;
  background-color: var(--text-dark);
  transition: var(--transition);
}

/* Mobile Menu */
.mobile-menu {
  position: fixed;
  top: 0;
  right: -100%;
  width: 80%;
  max-width: 300px;
  height: 100vh;
  background-color: white;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  padding: 6rem 2rem 2rem;
  box-shadow: -5px 0 15px rgba(0, 0, 0, 0.1);
  transition: right 0.3s ease;
}

.mobile-menu.active {
  right: 0;
}

.mobile-nav-link {
  padding: 1rem 0;
  font-size: 1.2rem;
  font-weight: 500;
  border-bottom: 1px solid var(--border-color);
  transition: var(--transition);
}

.mobile-nav-link:hover {
  color: var(--primary-color);
  transform: translateX(5px);
}

/* Menu Button Animation */
.mobile-menu-button.active span:nth-child(1) {
  transform: translateY(9px) rotate(45deg);
}

.mobile-menu-button.active span:nth-child(2) {
  opacity: 0;
}

.mobile-menu-button.active span:nth-child(3) {
  transform: translateY(-9px) rotate(-45deg);
}

/* Overlay */
.menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 990;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease, visibility 0.3s ease;
}

.menu-overlay.active {
  opacity: 1;
  visibility: visible;
}

@media (min-width: 768px) {
  .nav-links {
    display: flex;
  }
  .cta-button {
    display: block;
  }
  .mobile-menu-button {
    display: none;
  }
}
</style>
