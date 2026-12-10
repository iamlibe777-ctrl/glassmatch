import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/", // Esto asegura que los archivos carguen bien en Vercel
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
