import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 5173,
    watch: {
      ignored: [
        "**/3D_Assets/**",
        "**/2D_Assets/**",
        "**/Audio_Assets/**",
        "**/kenney_*/**",
      ],
    },
  },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three/examples")) return "three-addons";
          if (id.includes("node_modules/three")) return "three-core";
        },
      },
    },
  },
});
