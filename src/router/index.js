// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/features/admin/stores/auth";

import HomeView from "@/features/home/views/HomeView.vue";
import ProjectsView from "@/features/projects/views/ProjectsView.vue";
import SkillsView from "@/features/skills/views/SkillsView.vue";
import AboutView from "@/features/about/views/AboutView.vue";
import ContactView from "@/features/contact/views/ContactView.vue";
import ProjectDetailView from "@/features/projects/views/ProjectDetailView.vue";
import AdminLoginView from "@/features/admin/views/AdminLoginView.vue";
import CreateProjectView from "@/features/admin/views/projects/CreateProjectView.vue";
import AdminEditProjectView from "@/features/admin/views/projects/AdminEditProjectView.vue";
import AdminDashboardView from "@/features/admin/views/AdminDashboardView.vue";
import AdminDashboardProjectsView from "@/features/admin/views/projects/AdminDashboardProjectsView.vue";
import AdminCreateCategoryView from "@/features/admin/views/categories/AdminCreateCategoryView.vue";
import NotFoundView from "@/shared/views/NotFoundView.vue";
import ProjectPreview from "@/features/admin/views/projects/ProjectPreview.vue";
import BeyondCodeView from "@/features/beyond-code/views/BeyondCodeView.vue";
import CurrentFocusView from "@/features/current-focus/views/CurrentFocusView.vue";

const routes = [
  { path: "/", name: "Home", component: HomeView },
  { path: "/projects", name: "Projects", component: ProjectsView },
  { path: "/skills", name: "Skills", component: SkillsView },
  { path: "/current-focus", name: "Current Focus", component: CurrentFocusView },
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
