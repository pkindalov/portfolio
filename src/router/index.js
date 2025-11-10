// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";

import HomeView from "@/views/HomeView.vue";
import ProjectsView from "@/views/ProjectsView.vue";
import SkillsView from "@/views/SkillsView.vue";
import AboutView from "@/views/AboutView.vue";
import ContactView from "@/views/ContactView.vue";
import ProjectDetailView from "@/views/ProjectDetailView.vue";
import AdminLoginView from "@/views/admin/AdminLoginView.vue";
import CreateProjectView from "@/views/admin/projects/CreateProjectView.vue";
import AdminEditProjectView from "@/views/admin/projects/AdminEditProjectView.vue";
import AdminDashboardView from "@/views/admin/AdminDashboardView.vue";
import AdminDashboardProjectsView from "@/views/admin/projects/AdminDashboardProjectsView.vue";
import AdminCreateCategoryView from "@/views/admin/categories/AdminCreateCategoryView.vue";
import NotFoundView from "@/views/NotFoundView.vue";
import ProjectPreview from "@/views/admin/projects/ProjectPreview.vue";
import BeyondCodeView from "@/views/BeyondCodeView.vue";
import CurrentFocus from "@/components/sections/current-focus/CurrentFocus.vue";

const routes = [
  { path: "/", name: "Home", component: HomeView },
  { path: "/projects", name: "Projects", component: ProjectsView },
  { path: "/skills", name: "Skills", component: SkillsView },
  { path: "/current-focus", name: "Current Focus", component: CurrentFocus },
  { path: "/about", name: "About", component: AboutView },
  { path: "/contact", name: "Contact", component: ContactView },
  {path: "/beyond-code", name: "Beyond Code", component: BeyondCodeView },

  { path: "/projects/:id", name: "project-details", component: ProjectDetailView },
  { path: "/projects/preview/:id", name: "project-review", component: ProjectPreview },
  { path: "/projects/page/:page(\\d+)", name: "ProjectsPage", component: ProjectsView, props: true },

  { path: "/admin/login", name: "AdminLogin", component: AdminLoginView },
  { path: "/admin/create-project", name: "AdminCreateProject", component: CreateProjectView, meta: { requiresAdmin: true } },
  { path: "/admin/projects/:id/edit", name: "AdminEditProject", component: AdminEditProjectView, props: true, meta: { requiresAdmin: true } },
  { path: "/admin/dashboard", name: "AdminDashboard", component: AdminDashboardView, meta: { requiresAdmin: true } },
  { path: "/admin/projects", name: "AdminDashboardProjects", component: AdminDashboardProjectsView, meta: { requiresAdmin: true } },
  { path: "/admin/create-category", name: "AdminCreateCategory", component: AdminCreateCategoryView, meta: { requiresAdmin: true } },
  { path: "/:pathMatch(.*)*", name: "NotFound", component: NotFoundView },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    return { top: 0 };
  },
});

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore();
  // ensure store initialized (main already awaited but this is defensive)
  if (!auth.initialized) {
    await auth.init();
  }

  if (to.meta?.requiresAdmin) {
    if (!auth.user) {
      return next({ name: "Home", query: { redirect: to.fullPath } });
    }
    if (!auth.isAdmin) {
      return next({ name: "Home" });
    }
    return next();
  }

  next();
});

export default router;
