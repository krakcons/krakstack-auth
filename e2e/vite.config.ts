import { fileURLToPath } from "node:url";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  envDir: false,
  cacheDir: "./tmp/e2e-vite",
  optimizeDeps: {
    entries: ["e2e/fixtures/*.html"],
    exclude: ["@krak-stack/registry"],
    include: [
      "@base-ui/react > @base-ui/utils > use-sync-external-store/shim",
      "@base-ui/react > @base-ui/utils > use-sync-external-store/shim/with-selector",
    ],
  },
  resolve: {
    dedupe: [
      "@base-ui/react",
      "@effect/atom-react",
      "@krak-stack/registry",
      "@lucas-barake/effect-form-react",
      "@tanstack/react-router",
      "effect",
      "react",
      "react-dom",
    ],
    tsconfigPaths: true,
    alias: {
      "@/paraglide": fileURLToPath(
        new URL("../tmp/e2e-paraglide", import.meta.url),
      ),
      "@": fileURLToPath(new URL("../src", import.meta.url)),
    },
  },
  define: {
    "import.meta.env.VITE_KRAKSTACK_AUTH_URL": JSON.stringify(
      "http://127.0.0.1:4179",
    ),
    "import.meta.env.VITE_SITE_URL": JSON.stringify("http://127.0.0.1:4179"),
  },
  plugins: [
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./tmp/e2e-paraglide",
      strategy: ["cookie", "baseLocale"],
      cookieName: "locale",
    }),
    tailwindcss(),
    viteReact(),
  ],
  server: { host: "127.0.0.1", port: 4179, strictPort: true },
});
