import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/entrelinhas-apk/" : "/",
  plugins: [react()],
  server: { host: "0.0.0.0" },
  build: { outDir: "dist", sourcemap: false },
});
