import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // forwards /api requests to the Flask backend during development
    proxy: { "/api": "http://localhost:5000" },
  },
});
