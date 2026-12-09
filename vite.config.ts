import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const base = process.env.GITHUB_PAGES === "true" ? "/entrelinhas-apk/" : "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: { host: "0.0.0.0" },
  build: { outDir: "dist", sourcemap: false },
});
