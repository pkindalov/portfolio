import { createRouter, createWebHistory } from "vue-router";
import HomeView from "@/views/HomeView.vue";
import ProjectsView from "@/views/ProjectsView.vue";
import SkillsView from "@/views/SkillsView.vue";
import AboutView from "@/views/AboutView.vue";
import ContactView from "@/views/ContactView.vue";
import ProjectDetailView from "@/views/ProjectDetailView.vue";
import AdminLoginView from "@/views/AdminLoginView.vue";

const routes = [
  {
    path: "/",
    name: "Home",
    component: HomeView,
  },
  {
    path: "/projects",
    name: "Projects",
    component: ProjectsView,
  },
  {
    path: "/skills",
    name: "Skills",
    component: SkillsView,
  },
  {
    path: "/about",
    name: "About",
    component: AboutView,
  },
  {
    path: "/contact",
    name: "Contact",
    component: ContactView,
  },
  {
    path: "/projects/:id",
    name: "project-details",
    component: ProjectDetailView,
    // props: true,
  },
  {
    path: "/projects/page/:page(\\d+)",
    name: "ProjectsPage",
    component: ProjectsView,
    props: true, // so `page` shows up as a prop
  },
  {
    path: "/admin/login",
    name: "AdminLogin",
    component: AdminLoginView,
  }
];

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    if (to.hash) {
      return {
        el: to.hash,
        behavior: "smooth",
      };
    }
    return { top: 0 };
  },
});
