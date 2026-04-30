// src/main.js
import { createApp } from "vue";
import App from "./App.vue";
import "./assets/styles.css";
import Toast, { POSITION } from "vue-toastification";
import "vue-toastification/dist/index.css";
import '@fortawesome/fontawesome-free/css/all.css';
// import '@fortawesome/fontawesome-free/js/all.js'
import router from "./router";
import { createPinia } from "pinia";
import { useAuthStore } from "@/features/admin/stores/auth";

async function bootstrap() {
  const app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  app.use(router);
  app.use(Toast, { position: POSITION.TOP_RIGHT, timeout: 3000 });

  // init auth once, before mount (prevents race where components render before session restored)
  const auth = useAuthStore();
  try {
    await auth.init();
  } catch (err) {
    console.error("[main] auth.init error", err);
  }

  app.mount("#app");
}

bootstrap();
