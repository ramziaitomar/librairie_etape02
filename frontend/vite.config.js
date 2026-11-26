import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuration Vite pour le front-end LivresGourmands.net
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
