import { createApp } from "vue";
import App from "./App.vue";
import "./assets/styles.css";
import Toast, { POSITION } from "vue-toastification";
import "vue-toastification/dist/index.css";

const app = createApp(App);
app.use(Toast, {
  // position of toasts
  position: POSITION.TOP_RIGHT,
  // auto close after 3 seconds
  timeout: 3000,
  // you can add more options here:
  // closeOnClick: true,
  // pauseOnHover: true,
});

app.mount("#app");
