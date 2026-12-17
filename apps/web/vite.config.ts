import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import path from "path";
import { createApiProxy } from "./dev/api-proxy";

const DEV_PORT = 5173;
// apps/api en desarrollo. Debe coincidir con BETTER_AUTH_URL (origen de confianza de Better Auth).
const API_TARGET = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export default defineConfig({
  plugins: [TanStackRouterVite(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: DEV_PORT,
    strictPort: true,
    proxy: {
      "/api": createApiProxy({ target: API_TARGET, devPort: DEV_PORT }),
    },
  },
  build: {
    outDir: "dist/client",
  },
});
