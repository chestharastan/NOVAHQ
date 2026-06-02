import { defineConfig } from "vite";

export default defineConfig({
  // index.html in the project root is the entry point.
  server: {
    open: true,
  },
  build: {
    outDir: "dist",
    target: "es2018",
  },
});
