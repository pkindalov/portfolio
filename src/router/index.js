import { createRouter, createWebHistory } from "vue-router";
import { supabase } from "@/supabase.js";

import HomeView from "@/views/HomeView.vue";
import ProjectsView from "@/views/ProjectsView.vue";
import SkillsView from "@/views/SkillsView.vue";
import AboutView from "@/views/AboutView.vue";
import ContactView from "@/views/ContactView.vue";
import ProjectDetailView from "@/views/ProjectDetailView.vue";
import AdminLoginView from "@/views/AdminLoginView.vue";
import CreateProjectView from "@/views/CreateProjectView.vue";
import AdminEditProjectView from "@/views/AdminEditProjectView.vue";
import AdminDashboardView from "@/views/AdminDashboardView.vue";
import AdminDashboardProjectsView from "@/views/AdminDashboardProjectsView.vue";

const routes = [
  { path: "/", name: "Home", component: HomeView },
  { path: "/projects", name: "Projects", component: ProjectsView },
  { path: "/skills", name: "Skills", component: SkillsView },
  { path: "/about", name: "About", component: AboutView },
  { path: "/contact", name: "Contact", component: ContactView },

  {
    path: "/projects/:id",
    name: "project-details",
    component: ProjectDetailView,
  },
  {
    path: "/projects/page/:page(\\d+)",
    name: "ProjectsPage",
    component: ProjectsView,
    props: true,
  },

  { path: "/admin/login", name: "AdminLogin", component: AdminLoginView },
  {
    path: "/admin/create-project",
    name: "AdminCreateProject",
    component: CreateProjectView,
    beforeEnter: requireAdmin,
  },
  {
    path: "/admin/projects/:id/edit",
    name: "AdminEditProject",
    component: AdminEditProjectView,
    props: true,
  },
  {
    path: "/admin/dashboard",
    name: "AdminDashboard",
    component: AdminDashboardView,
    beforeEnter: requireAdmin,
  },
  {
    path: "/admin/projects",
    name: "AdminDashboardProjects",
    component: AdminDashboardProjectsView,
    beforeEnter: requireAdmin,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    return { top: 0 };
  },
});

export default router;

async function requireAdmin(to, from, next) {
  try {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    if (!session?.user)
      return next({ name: "Home", query: { redirect: to.fullPath } });

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", session.user.id)
      .single();
    if (error || !profile?.is_admin) return next({ name: "Home" });
    return next();
  } catch (err) {
    console.error("requireAdmin error", err);
    return next({ name: "Home" });
  }
}
