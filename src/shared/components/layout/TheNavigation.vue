<script setup>
import {ref, computed, onMounted, onUnmounted} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useAuthStore} from "@/features/admin/stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const menuOpen = ref(false);
const adminDropdownOpen = ref(false);
const adminDropdownRef = ref(null);

const mobileAdminOpen = ref(false);

const toggleMobileMenu = function () {
  menuOpen.value = !menuOpen.value;
  if (!menuOpen.value) {
    mobileAdminOpen.value = false;
  }
};

const closeMobileMenu = function () {
  menuOpen.value = false;
  adminDropdownOpen.value = false;
  mobileAdminOpen.value = false;
};

const toggleAdminDropdown = function (evt) {
  evt?.stopPropagation?.();
  adminDropdownOpen.value = !adminDropdownOpen.value;
};

const closeAdminDropdown = function () {
  adminDropdownOpen.value = false;
};

const toggleMobileAdmin = function (evt) {
  evt?.stopPropagation?.();
  mobileAdminOpen.value = !mobileAdminOpen.value;
};

const handleDocumentClick = function (e) {
  if (
      adminDropdownOpen.value &&
      adminDropdownRef.value &&
      !adminDropdownRef.value.contains(e.target)
  ) {
    closeAdminDropdown();
  }
};

const scrolled = ref(false);

const handleScroll = function () {
  scrolled.value = window.scrollY > 50;
};

const handleKeydown = function (e) {
  if (e.key === "Escape") {
    closeMobileMenu();
  }
};

onMounted(() => {
  window.addEventListener("scroll", handleScroll);
  document.addEventListener("click", handleDocumentClick);
  window.addEventListener("keydown", handleKeydown);
  handleScroll();
});
onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
  document.removeEventListener("click", handleDocumentClick);
  window.removeEventListener("keydown", handleKeydown);
});

// supports wildcard suffix '*' for startsWith matching
const isActiveRoute = function (path) {
  if (!path) return false;
  if (path.endsWith("*")) {
    const base = path.slice(0, -1);
    return route.path.startsWith(base);
  }
  return route.path === path;
};

const isAdmin = computed(() => Boolean(auth.isAdmin));
const displayName = computed(
    () => auth.profile?.full_name || auth.user?.email || "Admin",
);

const exitAdmin = async function () {
  await auth.signOut();
  closeAdminDropdown();
  closeMobileMenu();
  router.replace({name: "Home"});
};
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
            to="/projects"
            class="nav-link"
            :class="{ active: isActiveRoute('/projects') }"
        >Projects
        </router-link
        >
        <router-link
            to="/skills"
            class="nav-link"
            :class="{ active: isActiveRoute('/skills') }"
        >Skills
        </router-link
        >

        <router-link
            to="/current-focus"
            class="nav-link"
            :class="{ active: isActiveRoute('/current-focus') }"
        >Current Focus
        </router-link
        >

        <router-link
            to="/about"
            class="nav-link"
            :class="{ active: isActiveRoute('/about') }"
        >About
        </router-link
        >

        <router-link
            to="/cv"
            class="nav-link"
            :class="{ active: isActiveRoute('/cv') }"
        >CV
        </router-link
        >

        <router-link to="/beyond-code" class="nav-link" :class="{active: isActiveRoute('/beyond-code')}">
          Beyond Code
        </router-link>


        <router-link
            to="/contact"
            class="nav-link"
            :class="{ active: isActiveRoute('/contact') }"
        >Contact
        </router-link
        >

        <div
            v-if="isAdmin"
            ref="adminDropdownRef"
            class="nav-link admin-dropdown admin-dropdown__nav-link"
            :class="{ active: adminDropdownOpen }"
            @click.stop="toggleAdminDropdown"
            role="button"
            tabindex="0"
        >
          {{ displayName }} ▼
          <Transition name="dropdown">
            <div
                v-show="adminDropdownOpen"
                class="dropdown-menu dropdown-menu__window"
                @click.stop
            >
              <router-link
                  to="/admin/dashboard"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-gauge-high" aria-hidden="true"></i>Dashboard</router-link>
              <router-link
                  to="/admin/create-category"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-tags" aria-hidden="true"></i>Project Categories</router-link>
              <router-link
                  to="/admin/projects"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-folder-open" aria-hidden="true"></i>Projects</router-link>
              <router-link
                  to="/admin/current-focus"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-bullseye" aria-hidden="true"></i>Focus</router-link>
              <router-link
                  to="/admin/cv"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-file-lines" aria-hidden="true"></i>CV</router-link>
              <router-link
                  to="/admin/cv-files"
                  class="dropdown-item dropdown-menu__btn-link--default"
                  @click="closeMobileMenu(); closeAdminDropdown();"
              ><i class="fa-solid fa-file-arrow-up" aria-hidden="true"></i>CV Files</router-link>
              <button
                  class="dropdown-item dropdown-menu__btn-link--admin"
                  @click="exitAdmin"
              >
                <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>Exit Admin
              </button>
            </div>
          </Transition>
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

      <!-- Overlay for mobile menu -->
      <div :class="['menu-overlay', { active: menuOpen }]" @click="closeMobileMenu"></div>

      <div :class="['mobile-menu', { active: menuOpen }]" @click.stop>
        <!-- Top section: primary nav -->
        <div class="mobile-menu-section">
          <router-link
              to="/projects"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/projects') }"
              @click="closeMobileMenu"
          >Projects
          </router-link>
          <router-link
              to="/skills"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/skills') }"
              @click="closeMobileMenu"
          >Skills
          </router-link>
          <router-link
              to="/current-focus"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/current-focus') }"
              @click="closeMobileMenu"
          >Current Focus
          </router-link>
          <router-link
              to="/about"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/about') }"
              @click="closeMobileMenu"
          >About
          </router-link>
          <router-link
              to="/cv"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/cv') }"
              @click="closeMobileMenu"
          >CV
          </router-link>
          <router-link to="/beyond-code" class="mobile-nav-link" :class="{active: isActiveRoute('/beyond-code')}" @click="closeMobileMenu">
            Beyond Code
          </router-link>
          <router-link
              to="/contact"
              class="mobile-nav-link"
              :class="{ active: isActiveRoute('/contact') }"
              @click="closeMobileMenu"
          >Contact
          </router-link
          >
        </div>

        <!-- Admin section for mobile -->
        <div v-if="isAdmin" class="mobile-menu-section mobile-admin-section">
          <button
              class="mobile-nav-link mobile-admin-toggle"
              :aria-expanded="mobileAdminOpen"
              @click="toggleMobileAdmin"
          >
            {{ displayName }} <span class="caret" :class="{ open: mobileAdminOpen }">▾</span>
          </button>

          <div v-show="mobileAdminOpen" class="mobile-admin-children">
            <router-link
                to="/admin/dashboard"
                class="mobile-nav-sublink"
                :class="{ active: isActiveRoute('/admin/dashboard') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-gauge-high" aria-hidden="true"></i>Admin Dashboard</router-link>
            <router-link
                to="/admin/create-category"
                class="mobile-nav-sublink"
                :class="{ active: isActiveRoute('/admin/create-category') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-tags" aria-hidden="true"></i>Project Categories</router-link>
            <router-link
                to="/admin/projects"
                class="mobile-nav-sublink"
                :class="{ active: isActiveRoute('/admin/projects') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-folder-open" aria-hidden="true"></i>Projects</router-link>
            <router-link
                to="/admin/current-focus"
                class="mobile-nav-sublink"
                :class="{ active: route.path.startsWith('/admin/current-focus') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-bullseye" aria-hidden="true"></i>Focus</router-link>
            <router-link
                to="/admin/cv"
                class="mobile-nav-sublink"
                :class="{ active: route.path === '/admin/cv' || route.path.startsWith('/admin/cv/') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-file-lines" aria-hidden="true"></i>CV</router-link>
            <router-link
                to="/admin/cv-files"
                class="mobile-nav-sublink"
                :class="{ active: route.path.startsWith('/admin/cv-files') }"
                @click="closeMobileMenu"
            ><i class="fa-solid fa-file-arrow-up" aria-hidden="true"></i>CV Files</router-link>
            <button class="mobile-nav-sublink mobile-exit-btn" @click="exitAdmin">
              <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>Exit Admin
            </button>
          </div>
        </div>

        <!-- CTA at bottom of mobile menu -->
        <div class="mobile-menu-section mobile-cta">
          <button class="mobile-cta-button" @click="$router.push('/contact'); closeMobileMenu();">
            Get in Touch
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.navbar {
  --admin-menu-tint: rgba(14, 165, 233, 0.08);
  --admin-menu-tint-pressed: rgba(14, 165, 233, 0.16);
  --admin-danger: #b91c1c;
  --admin-danger-tint: rgba(185, 28, 28, 0.08);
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
  cursor: pointer;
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
  width: 3rem;
  height: 3rem;
  padding: 0.875rem 0.5625rem;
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
  max-width: 21.25rem;
  height: 100vh;
  background-color: var(--card-bg);
  z-index: 1001;
  display: flex;
  flex-direction: column;
  padding: 6rem 1.5rem 2rem;
  box-shadow: -5px 0 15px rgba(0, 0, 0, 0.08);
  transition: right 0.3s ease;
  overflow-y: auto;
}

.mobile-menu.active {
  right: 0;
}

.mobile-menu-section {
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 0.5rem;
  margin-bottom: 0.75rem;
}

/* Primary mobile links */
.mobile-nav-link {
  display: block;
  padding: 0.9rem 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--text-dark);
  border-bottom: 1px solid transparent;
  transition: var(--transition);
  text-decoration: none;
}

.mobile-nav-link:hover {
  color: var(--primary-color);
  transform: translateX(6px);
}

.mobile-nav-link.active {
  color: var(--primary-color);
}

/* Admin section in mobile */
.mobile-admin-section {
  padding-top: 0.2rem;
}

.mobile-admin-toggle {
  width: 100%;
  text-align: left;
  background: transparent;
  border: none;
  padding: 0.8rem 0;
  font-size: 1.05rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.caret {
  transition: transform 0.2s ease;
  font-size: 0.9rem;
  color: var(--text-light);
}

.caret.open {
  transform: rotate(-180deg);
}

/* mobile admin children (sublinks) */
.mobile-admin-children {
  padding-left: 0.5rem;
  margin-top: 0.25rem;
  display: flex;
  flex-direction: column;
}

.mobile-nav-sublink {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.5rem;
  padding: 0.5rem;
  font-size: 0.98rem;
  font-weight: 500;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  text-align: left;
  text-decoration: none;
  color: var(--text-dark);
  width: 100%;
  cursor: pointer;
  transition: background-color 0.2s ease-in-out, color 0.2s ease-in-out;
}

.mobile-nav-sublink i {
  flex: none;
  width: 1.25rem;
  text-align: center;
  color: var(--text-light);
  transition: color 0.2s ease-in-out;
}

.mobile-nav-sublink:hover,
.mobile-nav-sublink.active {
  background-color: var(--admin-menu-tint);
  color: var(--primary-dark);
}

.mobile-nav-sublink:hover i,
.mobile-nav-sublink.active i {
  color: var(--primary-dark);
}

.mobile-nav-sublink:active {
  background-color: var(--admin-menu-tint-pressed);
}

.mobile-nav-sublink:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: -2px;
}

.mobile-exit-btn {
  margin-top: 0.5rem;
  border-top: 1px solid var(--border-color);
  border-top-left-radius: 0;
  border-top-right-radius: 0;
  padding-top: 0.75rem;
  min-height: 3rem;
}

.mobile-exit-btn:hover {
  background-color: var(--admin-danger-tint);
  color: var(--admin-danger);
}

.mobile-exit-btn:hover i {
  color: var(--admin-danger);
}

/* CTA at bottom of mobile menu */
.mobile-cta {
  margin-top: auto;
  border-top: 1px solid var(--border-color);
  padding-top: 1rem;
}

.mobile-cta-button {
  width: 100%;
  padding: 0.7rem 1rem;
  border-radius: var(--border-radius);
  border: none;
  font-weight: 700;
  cursor: pointer;
  background: var(--primary-color);
  color: white;
}

/* Menu Button Animation */
.mobile-menu-button.active span:nth-child(1) {
  transform: translateY(0.5625rem) rotate(45deg);
}

.mobile-menu-button.active span:nth-child(2) {
  opacity: 0;
}

.mobile-menu-button.active span:nth-child(3) {
  transform: translateY(-0.5625rem) rotate(-45deg);
}

/* Overlay */
.menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.45);
  z-index: 1000;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease,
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

.dropdown-menu__btn-link--default,
.dropdown-menu__btn-link--admin {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: 2.5rem;
  padding: 0.5rem;
  border: none;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-dark);
  font: inherit;
  font-size: 0.95rem;
  font-weight: 500;
  white-space: nowrap;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.2s ease-in-out, color 0.2s ease-in-out;
}

.dropdown-menu__btn-link--default i,
.dropdown-menu__btn-link--admin i {
  flex: none;
  width: 1.25rem;
  text-align: center;
  color: var(--text-light);
  transition: color 0.2s ease-in-out;
}

.dropdown-menu__btn-link--default:hover,
.dropdown-menu__btn-link--default.router-link-active {
  background-color: var(--admin-menu-tint);
  color: var(--primary-dark);
}

.dropdown-menu__btn-link--default:hover i,
.dropdown-menu__btn-link--default.router-link-active i {
  color: var(--primary-dark);
}

.dropdown-menu__btn-link--default:active,
.dropdown-menu__btn-link--admin:active {
  background-color: var(--admin-menu-tint-pressed);
}

.dropdown-menu__btn-link--default:focus-visible,
.dropdown-menu__btn-link--admin:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: -2px;
}

/* Divider sits inside the padded window, so it is inset like the items */
.dropdown-menu__btn-link--admin {
  margin-top: 0.375rem;
  border-top: 1px solid var(--border-color);
  border-top-left-radius: 0;
  border-top-right-radius: 0;
  padding-top: 0.625rem;
  min-height: 2.75rem;
}

.dropdown-menu__btn-link--admin:hover {
  background-color: var(--admin-danger-tint);
  color: var(--admin-danger);
}

.dropdown-menu__btn-link--admin:hover i {
  color: var(--admin-danger);
}

.dropdown-menu__window {
  position: absolute;
  top: 100%;
  left: 0;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 13rem;
  padding: 0.375rem;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 0.75rem;
  box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.08);
  z-index: 2000;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-0.25rem);
}

@media (prefers-reduced-motion: reduce) {
  .dropdown-enter-active,
  .dropdown-leave-active {
    transition: none;
  }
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

  /* hide mobile elements on desktop */
  .mobile-menu,
  .menu-overlay {
    display: none;
  }
}
</style>
