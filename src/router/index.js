import { createRouter, createWebHistory } from "vue-router";

//TODO: import views here
import HomeView from "@/views/HomeView.vue";
import ProjectsView from "@/views/ProjectsView.vue";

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
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
