import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/**
 * Two entry points, each a self-contained IIFE: a content script cannot use
 * ES module imports, and the service worker is loaded as a module but must not
 * share chunks with it. So: no code splitting, no hashed names.
 */
export default defineConfig({
  plugins: [react()],
  define: {
    // React reads this; without it the dev build warns on every render.
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "chrome114",
    minify: true,
    rollupOptions: {
      input: {
        content: resolve(__dirname, "src/content.tsx"),
        background: resolve(__dirname, "src/background.ts"),
      },
      output: {
        format: "es",
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
        inlineDynamicImports: false,
        manualChunks: undefined,
      },
    },
  },
});
