import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import App from "./src/App.vue";
import IndexPage from "./src/pages/index/index.vue";

export function createApp() {
  const app = createSSRApp(App);
  app.use(createPinia());
  return {
    app
  };
}

// Fallback mount for plain Vite H5 entry.
if (typeof window !== "undefined") {
  const key = "__TRACTOR_H5_MOUNTED__";
  const w = window as any;
  if (!w[key]) {
    w[key] = true;
    const app = createSSRApp(IndexPage);
    app.use(createPinia());
    app.mount("#app");
  }
}
