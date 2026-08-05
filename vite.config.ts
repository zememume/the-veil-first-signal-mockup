import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The public preview is served from
// https://zememume.github.io/the-veil-first-signal-mockup/
// so the build, the dev server, and the production preview all run under
// that subpath. Runtime asset URLs resolve through import.meta.env.BASE_URL.
export default defineConfig({
  base: "/the-veil-first-signal-mockup/",
  plugins: [react()],
  server: {
    host: "0.0.0.0",
  },
  preview: {
    host: "0.0.0.0",
  },
});
