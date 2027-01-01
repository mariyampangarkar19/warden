import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the built dashboard also works from GitHub Pages (demo mode).
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5173 },
});
