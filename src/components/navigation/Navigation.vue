<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const menuOpen = ref(false);
const adminDropdownOpen = ref(false);
const adminDropdownRef = ref(null);

function toggleMobileMenu() {
  menuOpen.value = !menuOpen.value;
}
function closeMobileMenu() {
  menuOpen.value = false;
  adminDropdownOpen.value = false;
}
function toggleAdminDropdown(evt) {
  evt?.stopPropagation?.();
  adminDropdownOpen.value = !adminDropdownOpen.value;
}
function closeAdminDropdown() {
  adminDropdownOpen.value = false;
}

function handleDocumentClick(e) {
  if (
    adminDropdownOpen.value &&
    adminDropdownRef.value &&
    !adminDropdownRef.value.contains(e.target)
  ) {
    closeAdminDropdown();
  }
}

const scrolled = ref(false);
function handleScroll() {
  scrolled.value = window.scrollY > 50;
}

onMounted(() => {
  window.addEventListener("scroll", handleScroll);
  document.addEventListener("click", handleDocumentClick);
  handleScroll();
});
onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
  document.removeEventListener("click", handleDocumentClick);
});

function isActiveRoute(path) {
  return route.path === path;
}

const isAdmin = computed(() => !!auth.isAdmin);
const displayName = computed(
  () => auth.profile?.full_name || auth.user?.email || "Admin",
);

async function exitAdmin() {
  await auth.signOut();
  closeAdminDropdown();
  closeMobileMenu();
  router.replace({ name: "Home" });
}
</script>

<template>
  <header :class="['navbar', { scrolled }]">
    <div class="container">
      <router-link to="/" class="logo" @click="closeMobileMenu">
        <div class="logo-wrapper">
          <span class="logo-bracket">&lt;</span>
          <span class="logo-p">P</span><span class="logo-name">Kindalov</span>
          <span class="logo-bracket">/&gt;</span>
        </div>
      </router-link>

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
        <router-link
          to="/skills"
          class="nav-link"
          :class="{ active: isActiveRoute('/skills') }"
          >Skills</router-link
        >
        <router-link
          to="/about"
          class="nav-link"
          :class="{ active: isActiveRoute('/about') }"
          >About</router-link
        >
        <router-link
          to="/contact"
          class="nav-link"
          :class="{ active: isActiveRoute('/contact') }"
          >Contact</router-link
        >

        <div
          v-if="isAdmin"
          ref="adminDropdownRef"
          class="nav-link admin-dropdown admin-dropdown__nav-link"
          :class="{ active: adminDropdownOpen }"
          @click.stop="toggleAdminDropdown"
        >
          {{ displayName }} ▼
          <div
            v-show="adminDropdownOpen"
            class="dropdown-menu dropdown-menu__window"
            @click.stop
          >
            <router-link
              to="/admin/dashboard"
              class="dropdown-item dropdown-menu__btn-link--default"
              @click="
                closeMobileMenu();
                closeAdminDropdown();
              "
              >Dashboard</router-link
            >
            <router-link
              to="/admin/create-category"
              class="dropdown-item dropdown-menu__btn-link--default"
              @click="
                closeMobileMenu();
                closeAdminDropdown();
              "
              >Project Categories</router-link
            >
            <button
              class="dropdown-item dropdown-menu__btn-link--admin"
              @click="exitAdmin"
            >
              Exit Admin
            </button>
          </div>
        </div>
      </nav>

      <button class="cta-button" @click="$router.push('/contact')">
        Get in Touch
      </button>

      <button
        class="mobile-menu-button"
        :class="{ active: menuOpen }"
        @click="toggleMobileMenu"
        aria-label="Toggle menu"
      >
        <span></span><span></span><span></span>
      </button>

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
        <router-link
          to="/skills"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >Skills</router-link
        >
        <router-link
          to="/about"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >About</router-link
        >
        <router-link
          to="/contact"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >Contact</router-link
        >
        <router-link
          v-if="isAdmin"
          to="/admin/dashboard"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >Admin Dashboard</router-link
        >
        <router-link
          v-if="isAdmin"
          to="/admin/create-category"
          class="mobile-nav-link"
          @click="closeMobileMenu"
          >Project Categories</router-link
        >
      </div>
    </div>
  </header>
</template>

<style scoped>
/* (your styles unchanged) */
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
  transition:
    opacity 0.3s ease,
    visibility 0.3s ease;
}

.menu-overlay.active {
  opacity: 1;
  visibility: visible;
}

.admin-dropdown {
  user-select: none;
  color: var(--text-light);
  font-weight: 500;
  margin-left: 1rem;
  position: relative;
}
.admin-dropdown:hover,
.admin-dropdown.active {
  color: var(--text-dark);
}

.admin-dropdown__nav-link {
  position: relative;
  cursor: pointer;
  color: var(--primary-color);
}

.dropdown-menu .dropdown-item:hover {
  background-color: var(--primary-color);
  color: white !important;
}

.dropdown-menu__btn-link--default {
  display: block;
  padding: 0.5rem 1rem;
  color: #333;
  text-decoration: none;
}

.dropdown-menu__btn-link--admin {
  width: 100%;
  padding: 0.5rem 1rem;
  border: none;
  background: var(--primary-color);
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}

.dropdown-menu__window {
  position: absolute;
  top: 100%;
  left: 0;
  background: white;
  border: 1px solid #ddd;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  min-width: 150px;
  z-index: 2000;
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
