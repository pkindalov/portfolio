// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/features/admin/stores/auth";

const routes = [
  { path: "/", name: "Home", meta: { title: "Panayot Kindalov | Full-Stack Web Developer" }, component: () => import("@/features/home/views/HomeView.vue") },
  { path: "/projects", name: "Projects", meta: { title: "Projects | Panayot Kindalov" }, component: () => import("@/features/projects/views/ProjectsView.vue") },
  { path: "/skills", name: "Skills", meta: { title: "Skills | Panayot Kindalov" }, component: () => import("@/features/skills/views/SkillsView.vue") },
  { path: "/current-focus", name: "Current Focus", meta: { title: "Current Focus | Panayot Kindalov" }, component: () => import("@/features/current-focus/views/CurrentFocusView.vue") },
  { path: "/about", name: "About", meta: { title: "About | Panayot Kindalov" }, component: () => import("@/features/about/views/AboutView.vue") },
  { path: "/contact", name: "Contact", meta: { title: "Contact | Panayot Kindalov" }, component: () => import("@/features/contact/views/ContactView.vue") },
  { path: "/cv", name: "CV", meta: { title: "CV | Panayot Kindalov" }, component: () => import("@/features/cv/views/CvView.vue") },
  { path: "/beyond-code", name: "Beyond Code", meta: { title: "Beyond Code | Panayot Kindalov" }, component: () => import("@/features/beyond-code/views/BeyondCodeView.vue") },

  { path: "/projects/:id", name: "project-details", meta: { title: "Project | Panayot Kindalov" }, component: () => import("@/features/projects/views/ProjectDetailView.vue") },
  { path: "/projects/preview/:id", name: "project-review", meta: { title: "Preview | Panayot Kindalov" }, component: () => import("@/features/admin/views/projects/ProjectPreview.vue") },
  { path: "/projects/page/:page(\\d+)", name: "ProjectsPage", meta: { title: "Projects | Panayot Kindalov" }, component: () => import("@/features/projects/views/ProjectsView.vue"), props: true },

  { path: "/admin/login", name: "AdminLogin", meta: { title: "Admin Login" }, component: () => import("@/features/admin/views/AdminLoginView.vue") },
  { path: "/admin/create-project", name: "AdminCreateProject", meta: { requiresAdmin: true, title: "Create Project | Admin" }, component: () => import("@/features/admin/views/projects/CreateProjectView.vue") },
  { path: "/admin/projects/:id/edit", name: "AdminEditProject", props: true, meta: { requiresAdmin: true, title: "Edit Project | Admin" }, component: () => import("@/features/admin/views/projects/AdminEditProjectView.vue") },
  { path: "/admin/dashboard", name: "AdminDashboard", meta: { requiresAdmin: true, title: "Dashboard | Admin" }, component: () => import("@/features/admin/views/AdminDashboardView.vue") },
  { path: "/admin/projects", name: "AdminDashboardProjects", meta: { requiresAdmin: true, title: "Projects | Admin" }, component: () => import("@/features/admin/views/projects/AdminDashboardProjectsView.vue") },
  { path: "/admin/create-category", name: "AdminCreateCategory", meta: { requiresAdmin: true, title: "Create Category | Admin" }, component: () => import("@/features/admin/views/categories/AdminCreateCategoryView.vue") },
  { path: "/admin/current-focus", name: "AdminCurrentFocus", meta: { requiresAdmin: true, title: "Current Focus | Admin" }, component: () => import("@/features/admin/views/current-focus/AdminCurrentFocusListView.vue") },
  { path: "/admin/current-focus/create", name: "AdminCreateCurrentFocus", meta: { requiresAdmin: true, title: "Add Focus | Admin" }, component: () => import("@/features/admin/views/current-focus/AdminCreateCurrentFocusView.vue") },
  { path: "/admin/current-focus/:id/edit", name: "AdminEditCurrentFocus", props: true, meta: { requiresAdmin: true, title: "Edit Focus | Admin" }, component: () => import("@/features/admin/views/current-focus/AdminEditCurrentFocusView.vue") },

  { path: "/admin/cv", name: "AdminCv", meta: { requiresAdmin: true, title: "CV | Admin" }, component: () => import("@/features/admin/views/cv/AdminCvListView.vue") },
  { path: "/admin/cv/create", name: "AdminCvCreate", meta: { requiresAdmin: true, title: "Add CV Entry | Admin" }, component: () => import("@/features/admin/views/cv/AdminCvCreateView.vue") },
  { path: "/admin/cv/:id/edit", name: "AdminCvEdit", props: true, meta: { requiresAdmin: true, title: "Edit CV Entry | Admin" }, component: () => import("@/features/admin/views/cv/AdminCvEditView.vue") },
  { path: "/admin/cv-files", name: "AdminCvFiles", meta: { requiresAdmin: true, title: "CV Files | Admin" }, component: () => import("@/features/admin/views/cv/AdminCvFilesView.vue") },
  { path: "/admin/cv/skills", name: "AdminCvSkills", meta: { requiresAdmin: true, title: "CV Skills | Admin" }, component: () => import("@/features/admin/views/cv/AdminCvSkillsView.vue") },
  { path: "/:pathMatch(.*)*", name: "NotFound", meta: { title: "404 | Panayot Kindalov" }, component: () => import("@/shared/views/NotFoundView.vue") },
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
  if (!auth.initialized) {
    await auth.init();
  }

  if (to.meta?.title) {
    document.title = to.meta.title;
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
