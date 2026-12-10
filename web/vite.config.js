import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

// Three pages, built to plain static files with relative paths. The plain-JS core
// (store, Arbiter, data, runtime) is not bundled: pages load it at run time by URL, so the
// runtime's site actions and the interface share one instance.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "app",
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, "index.html"),
        workbench: resolve(import.meta.dirname, "workbench.html"),
        about: resolve(import.meta.dirname, "about.html"),
        desk: resolve(import.meta.dirname, "desk.html"),
        settings: resolve(import.meta.dirname, "settings.html"),
        updates: resolve(import.meta.dirname, "updates.html"),
      },
    },
  },
});
